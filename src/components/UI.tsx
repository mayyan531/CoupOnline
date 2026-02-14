import { useGameEngine } from '../hooks/useGameEngine'
import { myPlayer, type PlayerState } from 'playroomkit';

interface Props {

}

const UI = (props: Props) => {
    const {
        timer,
        playerStart,
        playerTurn,
        phase,
        players,
        timerToZero, 
        playersLost,
        startGame,
        playersOut
    } = useGameEngine();

    const me = myPlayer(); // coins, cards, chosenAction, playerCounter, playerChallenge
    const chosenAction = players[playerTurn]?.getState("chosenAction")
    const currPlayer = players[playerTurn]?.getProfile().name
    const isCurrPlayer = players[playerTurn]?.id === me.id
    const cards = me.getState("cards") || [];
    const coins = me.getState("coins") || 0;
    let target = -1
    let counterer = null;
    let label = '';
    let counters : string[] = [];

    switch(phase){
        case "lobby":
            const startingPlayer = players[playerStart]?.getProfile().name
            label = `${startingPlayer} will start`

            break;

        case "pickAction":
            label = isCurrPlayer 
                ? "Take one action"
                : `Waiting for ${currPlayer} to take an action`

            break;

        case "counterOrChallenge":
            label = isCurrPlayer
                ? "Waiting for other players"
                : `${currPlayer} is claiming ${chosenAction}`
            
            counters = 
                chosenAction === "foreignAid" ? ["duke"] 
                : chosenAction === "assassin" ? ["contessa"]
                : chosenAction === "captain" ? ["ambassador", "captain"]
                : []
            break;
        
        case "performAction":
            switch(chosenAction){
                case "income":
                    label = `${currPlayer} takes one coin`
                    break;

                case "foreignAid":
                    label = `${currPlayer} takes two coins`
                    break;
                
                case "coup":
                    target = players[playerTurn]?.getState('target')
                    label = `${currPlayer} launches a coup on ${players[target]?.getProfile().name}`
                    break;
                
                case "duke":
                    label = `${currPlayer} uses duke and takes three coins`
                    break;
                
                case "captain":
                    target = players[playerTurn]?.getState('target')
                    label = `${currPlayer} uses captain and steals two coins from ${players[target]?.getProfile().name}`
                    break;
                
                case "assassin":
                    target = players[playerTurn]?.getState('target')
                    label = `${currPlayer} uses assassin to assassinate ${players[target]?.getProfile().name}`
                    break;
                
                case "ambassador":
                    label = `${currPlayer} uses ambassador and picks up two cards`
                    break;
                
                default:
                    break;
            }

            break;

        case "checkCounter":
            counterer = players[players[playerTurn]?.getState('playerCounter')];
            label = `${counterer?.getProfile().name} is trying to counter ${currPlayer}'s ${chosenAction} with ${counterer?.getState('counterAction')}`
            break;

        case "checkChallenge":
            const challenger = players[players[playerTurn]?.getState("playerChallenge")]

            if(players[playerTurn]?.getState('playerCounter') === -1){
                label = `${challenger?.getProfile().name} challenges ${currPlayer}'s ${chosenAction}`
            }
            else{
                let counterer = players[players[playerTurn]?.getState('playerCounter')]
                label = `${challenger?.getProfile().name} challenges ${counterer.getProfile().name}'s ${counterer.getState('counterAction')}`
            }

            break;

        case "verifyChallenge":
            const isCounter = players[playerTurn]?.getState('playerCounter') !== -1
            counterer = players[players[playerTurn]?.getState('playerCounter')]

            const playerToCheck = isCounter ? counterer?.getProfile().name : currPlayer;
            const actionToCheck = isCounter ? counterer.getState('counterAction') : chosenAction
        
            label = players[playerTurn].getState("hasCard") 
                ? `${playerToCheck} has ${actionToCheck}` 
                : `${playerToCheck} does not have ${actionToCheck}`

            break;
        
        case "ambassadorDiscard":
            label = `${currPlayer} is choosing 2 cards to discard`

            break;

        case "loseInfluence":
            playersLost.forEach(player => {
                label += `${players[player]?.getProfile().name} must reveal a card`
            })
            playersOut.forEach(player => {
                label += `${players[player]?.getProfile().name} has been eliminated`
            })

            break;

        case "gameOver":
            const winner = players.find(player => !player.getState("dead"))
            label = `${winner?.getProfile().name} wins the game!`
            break;

        default:
            break;
    }

    const setAction = (action: string) => {
        if(phase == 'pickAction' && isCurrPlayer){
            console.log("choose", action)
            me.setState('chosenAction', action, true);
        }
    }

    const setDiscard = (cardIndex: number) => {
        if(phase == 'ambassadorDiscard' && isCurrPlayer && !me.getState('discard')?.includes(cardIndex)){
            let discards = me.getState('discard') || [];
            if(discards.length >=2 ){
                discards[0] = discards[1];
                discards[1] = cardIndex;
            }
            else{
                discards.push(cardIndex);
            }
            console.log("discarding", discards)
            me.setState('discard', discards, true);
        }
        else if(phase == 'loseInfluence'){
            if (playersLost.includes(players.findIndex((player) => player.id === me.id))){
                let discards = me.getState('discard') || [0];
                discards[0] = cardIndex;
                me.setState('discard', discards, true);
                console.log("losing influence",cards[discards[0]], "from index", discards, "from cards", cards)
            }
        }   
    }

    const setTarget = (targetIndex: number) => {
        if(phase == 'pickAction' && isCurrPlayer && (chosenAction==="captain" || chosenAction==="assassin" || chosenAction==="coup")){
            if(targetIndex === playerTurn) return; // cannot target self
            me.setState('target', targetIndex, true);
            console.log("targeting", players[targetIndex]?.getProfile().name)
        }
    }

    const setPlayerChallenge = () => {
        const playerIndex = players.findIndex((player) => player.id === me.id)
        players[playerTurn]?.setState("playerChallenge", playerIndex, true)
    }

    const setPlayerCounter = (counter: string) => {
        const playerIndex = players.findIndex((player) => player.id === me.id)
        players[playerTurn]?.setState("playerCounter", playerIndex, true)
        me.setState("counterAction", counter, true);
    }

  return (

    <div className='fixed top-0 left-0 right-0 bottom-0'>
        {/* Timer */}
        <div className=" flex items-center gap-1 w-10">
            <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.5}
                stroke="currentColor"
                className="w-6 h-6"
            >
                <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                />
            </svg>
            <h2 className="text-2xl font-bold text-center uppercase">{timer}</h2>
        </div>

        {/* Temp deck */}
        <div className='absolute bottom-0'>
            <div>
                Coins: {coins}
            </div>
            {cards.map((card: string, i:number) => {
                return(
                    <img key = {i} src={`../images/${card}.png`} width={'100px'} 
                        onClick={() => {
                            setAction(card)
                            setDiscard(i)
                        }}
                    />
                )
            })}
        </div>

        {/* Temp actions */}
        <div className='absolute bottom-0 right-[20%] flex'>
            <img src={`../images/duke.png`} width={'100px'} onClick={() => {setAction("duke")}}/>
            <img src={`../images/assassin.png`} width={'100px'} onClick={() => {if(coins >= 3) setAction("assassin")}}/>
            <img src={`../images/ambassador.png`} width={'100px'} onClick={() => {setAction("ambassador")}}/>
            <img src={`../images/captain.png`} width={'100px'} onClick={() => {setAction("captain")}}/>
            <img src={`../images/contessa.png`} width={'100px'} onClick={() => {setAction("contessa")}}/>
        </div>

        <div className='absolute right-0 top-[50%]'>
            <div onClick={() => {setAction("income")}} >
                Income
            </div>

            <div onClick={() => {setAction("foreignAid")}}>
                Foreign Aid
            </div>

            <div onClick={() => {if(coins >= 7) setAction("coup")}}>
                Coup
            </div>
        </div>

        <div>
            {players.map((player, idx) => {
                return(
                    <div 
                        key={idx}
                        onClick={() => {setTarget(idx)}}
                    >
                        {player.getProfile().name} - Coins: {player.getState("coins")}
                    </div>
                )
            })}
        </div>

        {/* Label */}
        <div className='absolute top-0 right-[50%]'>
            {label}
        </div>

        <div>
            {phase === "gameOver" && 
                <button onClick={startGame}>
                    Play Again
                </button>
            }
        </div>

        <div className={`${ (phase === 'counterOrChallenge' && players[playerTurn]?.getState("playerChallenge")==-1 && players[playerTurn]?.getState("playerCounter")==-1 && !isCurrPlayer  ) ? "block" : "hidden"}`}>
            {counters.map((counter, idx) => (
                <button 
                    key={idx}
                    onClick = {() => {
                        setPlayerCounter(counter)
                        timerToZero();
                    }}>
                    counter with {counter}
                </button>
            ))}

            <button className=''
                onClick={() => {
                    setPlayerChallenge();
                    timerToZero();
                }}
                >
                challenge {players[playerTurn]?.getProfile().name}
            </button>
        </div>

        <div className={`${(phase === 'checkCounter' && players[playerTurn]?.getState("playerChallenge")==-1 && me.id !== players[players[playerTurn]?.getState('playerCounter')]?.id ) ? 'block' : 'hidden'}`}>
            <button className=''
                onClick={() => {
                    setPlayerChallenge();
                    timerToZero();
                }}
                >
                challenge {players[players[playerTurn]?.getState('playerCounter')]?.getProfile().name}
            </button>
        </div>
    </div>
  )
}

export default UI