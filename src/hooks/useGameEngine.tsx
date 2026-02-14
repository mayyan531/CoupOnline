import { randInt } from "../utils/math";
import { useControls } from "leva";
import { getState, isHost, onPlayerJoin, useMultiplayerState, usePlayersList, type PlayerState } from "playroomkit";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";

const TIME_LIMIT = 2;
const TIME_LOBBY = 5;
const STARTING_CARDS = 2;
const STARTING_COINS = 2;

interface Context {
    players: PlayerState[],
    timer: number,
    playerStart: number,
    playerTurn: number,
    deck: string[],
    phase: string,
    timerToZero: () => void
    playersLost: number[],
    startGame: () => void,
    playersOut: number[],
}

const GameEngineContext = createContext<Context | undefined>(undefined);

interface Props {
    children: ReactNode
} 

export const GameEngineProvider = ({ children }: Props) => {
    const [timer, setTimer] = useMultiplayerState("timer", 0);
    const [playerStart, setPlayerStart] = useMultiplayerState("playerStart", 0);
    const [playerTurn, setPlayerTurn] = useMultiplayerState("playerTurn", 0);
    const [deck, setDeck] = useMultiplayerState("deck", []);
    const [phase, setPhase] = useMultiplayerState("phase", "");
    const [playersLost, setPlayersLost] = useMultiplayerState("playersLost", [])
    const [playersOut, setPlayersOut] = useMultiplayerState("playersOut", [])

    /* Sort list of players so that all players have the same player list */
    const players = usePlayersList(true);
    players.sort((a,b) => a.id.localeCompare(b.id));

    /* game variables */
    const gameState = {
        players,
        timer,
        playerStart, 
        playerTurn,
        deck,
        phase,
        playersLost,
        playersOut
    };

    /* DEBUG pause controls */
    const { paused } = useControls({
        paused: false
    });
 
    /* Function to distribute cards */
    const distributeCards = (numCards:number, player?:PlayerState) => {
        const newDeck = [...getState("deck")];
        
        if (player){
            console.log("dealing to one player ", player.getProfile().name)
            const newCards = player.getState("cards") || [];

            for (let i = 0; i < numCards; i++){
                const randomIndex = randInt(0, newDeck.length-1);

                console.log("taken from index", randomIndex)
                console.log(player.getProfile().name + " dealt " + newDeck[randomIndex]);

                newCards.push(newDeck[randomIndex]);
                newDeck.splice(randomIndex, 1);
            }

            player.setState("cards", newCards, true);
            console.log(newCards)
        }
        else{
            console.log("dealing to all")
            players.forEach((player) => {
                const newCards = player.getState("cards") || [];

                for (let i = 0; i < numCards; i++){
                    const randomIndex = randInt(0, newDeck.length-1);
                    newCards.push(newDeck[randomIndex]);
                    newDeck.splice(randomIndex, 1);
                }

                player.setState("cards", newCards, true);
                console.log(newCards);
            })
        }

        console.log(newDeck)
        setDeck(newDeck, true);
    }

    /* Set up game start */
    const startGame = () => {
        if (isHost()){
            /* setting up game variables */
            console.log("Start Game")
            setTimer(TIME_LOBBY, true);
            setPhase("lobby", true);
            const randomPlayer = randInt(0, players.length - 1);
            setPlayerStart(randomPlayer, true);
            setPlayerTurn(randomPlayer, true);
            console.log("First player is", randomPlayer)
            setDeck(
                [
                    ...new Array(3).fill(0).map(() => "duke"),
                    ...new Array(3).fill(0).map(() => "assassin"),
                    ...new Array(3).fill(0).map(() => "captain"),
                    ...new Array(3).fill(0).map(() => "ambassador"),
                    ...new Array(3).fill(0).map(() => "contessa"),
                ], true
            )

            /* setting up player variables */
            players.forEach((player, i) => {
                player.setState("cards", [], true);
                player.setState("coins", STARTING_COINS, true);
                player.setState("chosenAction", "income", true);
                player.setState("counterAction", "income", true)
                player.setState("playerChallenge", -1, true);
                player.setState("playerCounter", -1, true);
                player.setState("hasCard", false, true);
                player.setState("target", (i + 1) % players.length, true);
                player.setState("lostInfluence", [], true);
                player.setState("discard", [0], true);
                player.setState("dead", false, true)
            })
            distributeCards(STARTING_CARDS);

            setTimeout(() => {
                setTimer(TIME_LIMIT, true);
                setPhase('pickAction', true);
            }, 5000)
        }
    }
    
    useEffect(() => {
        startGame();
        onPlayerJoin(startGame);        
    }, [])

    const performCardActions = (nextPhase: string, playerDiscard?: PlayerState, loser?: number) => {
        let player =  players[playerTurn]
        let action = player.getState("chosenAction")
        let playersLostNew = loser ? [loser] : []
        let newphase = nextPhase

        console.log("performing card action ", action)

        switch(action){
            case("duke"):
                console.log("sucessful duke")
                let coins = player.getState("coins") + 3
                player.setState("coins", coins, true);
                break;   
            
            case("assassin"):
                console.log("sucessful assassin")
                let assassinated = player.getState("target");
                playersLostNew.push(assassinated)
                newphase = 'loseInfluence'
                break;
                
            case("ambassador"):
                console.log("sucessful ambassador")
                distributeCards(2, player);
                console.log("Player cards and deck after 2 cards distributed", player.getState("cards"))
                player.setState("discard", [0, 1], true)
                console.log(deck)
                newphase = 'ambassadorDiscard'
                break;

            case("captain"):
                console.log("sucessful captain")
                let playerCoins = player.getState("coins") + 2
                console.log(`${player.getProfile().name} gets 2 coins ${playerCoins}`)
                player.setState("coins", playerCoins, true);

                let target = players[player.getState("target")];
                let newCoins = target.getState("coins") - 2;
                target.setState("coins", newCoins, true)
                
                break;
            
            default:
                break;
        }  

        if (playerDiscard){
            let cards : string[] = playerDiscard.getState("cards")
            console.log("player cards are ", cards)
            cards.find((card, i) => {
                if(card === action){
                    cards.splice(i, 1);
                    console.log("index ", i)
                    return true;
                } 
            })
            console.log("player cards are ", cards)
            playerDiscard.setState("cards", cards, true)
            deck.push(action)
            distributeCards(1, playerDiscard);
        }
        if(newphase === 'pickAction'){
            turnReset();
        }
        if(playersLostNew.length > 0){
            sortPlayersLost(playersLostNew);
        }
        setTimer(TIME_LIMIT, true);
        setPhase(newphase, true);
    }

    const turnReset = () => {
        players.forEach((player, i) => {
            let nextAlivePlayer = (i + 1) % players.length
            while (players[nextAlivePlayer].getState("dead")){
                nextAlivePlayer = (nextAlivePlayer + 1) % players.length
            }
            player.setState("chosenAction", "income", true);
            player.setState("counterAction", "income", true)
            player.setState("playerChallenge", -1, true);
            player.setState("playerCounter", -1, true);
            player.setState("hasCard", false, true);
            player.setState("target", nextAlivePlayer, true);
            player.setState("discard", [0], true);
        })

        let nextPlayer = (playerTurn + 1) % players.length;
        while (players[nextPlayer].getState("dead")){
            nextPlayer = (nextPlayer + 1) % players.length
        }

        if(players[nextPlayer].getState("coins") >= 10){
            console.log(players[nextPlayer].getProfile().name + " has 10 or more coins, must coup")
            players[nextPlayer].setState("chosenAction", "coup", true);
        }
        setPlayerTurn(nextPlayer, true);
        setPlayersLost([], true);
        setPlayersOut([], true);
    }

    const checkGameOver = () => {
        console.log("Checking game over, players left: ", players.length)
        const alive = players.filter(player => !player.getState("dead"));
        if(alive.length === 1){
            console.log(alive[0].getProfile().name + " wins the game!")
            return true;
        }
        return false;
    }

    const sortPlayersLost = (lost : number[]) => {
        let out : number[] = [];

        console.log("Sorting players lost ", lost)

        lost.forEach((player: number) => {
            let p = players[player]
            if (p.getState("lostInfluence").length === 1){
                console.log(p.getProfile().name + " has been eliminated from the game")
                p.setState("dead", true, true)
                p.setState("coins", 0, true)
                p.setState("lostInfluence", p.getState("lostInfluence").push(p.getState('cards')[0]), true)
                p.setState("cards", [], true)
                players.splice(player, 1)
                out.push(player)
            }
        })

        setPlayersLost(lost.filter((player: number) => !out.includes(player)), true);
        setPlayersOut(out, true);
        console.log("Players lost after sorting ", lost)
    }

    /* Game logic for going into the next phase */
    const phaseEnd = () => {
        let player =  players[playerTurn]
        let action = player.getState("chosenAction")

        switch (phase){ // possible phases: "lobby" "pickAction" "counterOrChallenge" "checkChallenge" "performAction" "checkCounter" "verifyChallenge"
            case ("pickAction"):// possible actions: "income" "foreignAid" "duke" "assassin" "ambassador" "captain" "contessa" "coup"
                console.log(player.getProfile().name + " picked " + action)

                switch(action){
                    case("income"):
                        setTimer(TIME_LIMIT, true);
                        setPhase("performAction",true);

                        break;

                    case('coup'):
                        setTimer(TIME_LIMIT, true);
                        setPhase("performAction",true);
                        
                        break;

                    default: //all other actions can be countered or challenged
                        setTimer(TIME_LIMIT, true);
                        setPhase("counterOrChallenge",true);

                        break;
                }

                break;
            
            case("counterOrChallenge"):
                console.log("Phase counterOrChallenge")

                if (player.getState("playerChallenge")!==-1){
                    setTimer(5, true);
                    setPhase("checkChallenge", true);
                }
                else if (player.getState("playerCounter")!==-1){
                    setTimer(5, true);
                    player.setState("playerChallenge", -1, true);
                    setPhase("checkCounter", true);
                }
                else{
                    setTimer(TIME_LIMIT, true),
                    setPhase("performAction", true);
                }

                break;

            case("performAction"):
                console.log("Phase performAction")
                let newCoins = 0

                switch(action){
                    case('foreignAid'):
                        newCoins = player.getState("coins") + 2
                        player.setState('coins', newCoins, true);
                        setPhase("pickAction", true);
                        turnReset();
                        setTimer(TIME_LIMIT, true);
                        break;

                    case("income"):
                        newCoins = player.getState("coins") + 1
                        player.setState('coins', newCoins, true);
                        setPhase("pickAction", true);
                        turnReset();
                        setTimer(TIME_LIMIT, true);
                        break;

                    case('coup'):
                        newCoins = player.getState("coins") - 7;
                        player.setState('coins', newCoins, true);
                        sortPlayersLost([player.getState('target')]);
                        setPhase("loseInfluence", true);
                        setTimer(TIME_LIMIT, true);
                        break;

                    default:
                        performCardActions('pickAction')
                }
                break;
            
            case("checkCounter"):
                console.log("phase checkCounter waiting for player to challenge counter")
                if (player.getState('playerChallenge') !== -1){
                    setTimer(TIME_LIMIT, true);
                    setPhase('verifyChallenge', true);
                }
                else{
                    turnReset();
                    setPhase('pickAction', true);
                }

                setTimer(TIME_LIMIT, true); 
                break;

            case("checkChallenge"):
            console.log("check challenge")
                let success = false;
                let checkedPlayer = player.getState("playerCounter") === -1 ? player : players[player.getState('playerCounter')]
                let checkedAction = player.getState("playerCounter") === -1 ? action : checkedPlayer.getState('counterAction')

                success = checkedPlayer.getState("cards").includes(checkedAction)

                player.setState("hasCard", success, true);
                setTimer(TIME_LIMIT, true);
                setPhase("verifyChallenge", true);

                break;

            case("verifyChallenge"):
                console.log("phase verifyChallenge")

                const hasCard = player.getState("hasCard");
                const isCounter = player.getState('playerCounter') !== -1;
                const claimingPlayer = isCounter ? player.getState('playerCounter') : playerTurn
                console.log("is counter? ", isCounter, " claiming player ", claimingPlayer)

                if (hasCard) {
                    console.log("has card")
                    console.log(player.getState("playerChallenge"));

                    if(isCounter){
                        sortPlayersLost([player.getState("playerChallenge")])
                        setPhase('loseInfluence', true)
                        setTimer(TIME_LIMIT, true);
                    }
                    else{
                        performCardActions('loseInfluence', players[claimingPlayer], player.getState("playerChallenge"));
                    }
                }
                else{
                    console.log("no card")
                    console.log("players lost before sorting", claimingPlayer)

                    if(isCounter){
                        performCardActions('loseInfluence', claimingPlayer);
                    }
                    else{
                        sortPlayersLost([claimingPlayer]);
                        setTimer(TIME_LIMIT, true);
                        setPhase('loseInfluence', true);
                    }
                }
                
                break;

            case("ambassadorDiscard"):
                console.log("phase ambassadorDiscard");

                let cards : string[] = player.getState("cards");
                let discard : number[] = player.getState("discard");

                console.log(discard)

                discard.forEach(i => deck.push(cards[i]));
                player.setState("cards", cards.filter((_, i) => !discard.includes(i)), true);
                
                console.log(deck)

                setTimer(TIME_LIMIT, true);

                if(playersLost.length > 0){
                    setPhase("loseInfluence", true);
                }
                else{
                    turnReset();
                    setTimer(TIME_LIMIT, true);
                    setPhase("pickAction", true);
                }

                break;

            case("loseInfluence"):
                console.log("phase loseInfluence");

                playersLost.forEach((player: number) => {
                    let p = players[player]
                    let newCards = p.getState("cards");

                    p.setState("lostInfluence", [newCards[p.getState("discard")]], true)
                    newCards.splice(p.getState("discard"), 1)
                    p.setState("cards", newCards, true)
                })
                

                if (checkGameOver()){
                    setTimer(TIME_LIMIT, true);
                    setPhase("gameOver", true);
                }
                else{
                    turnReset();
                    setTimer(TIME_LIMIT, true);
                    setPhase("pickAction", true);
                }

                break;
            
            case("gameOver"):
                console.log("Game Over");
                break;
            
            default:
                break;
        }
    }

    /* Set up timer */
    const timerInterval = useRef<any>(null);
    
    const runTimer = () => {
        timerInterval.current = setInterval(() => {
            if (!isHost()) return;
            if (paused) return;

            let newTime = getState("timer") - 1

            if (newTime < 0){
                phaseEnd();
            }
            else{
                setTimer(newTime, true);
            }
        }, 1000)
    }

    const clearTimer = () => {
        clearInterval(timerInterval.current);
    }
    
    const timerToZero = () => {
        setTimer(0, true)
    }

    useEffect(() => {
        runTimer();
        return clearTimer;
    }, [paused, phase])

    return (
        <GameEngineContext.Provider value={ {...gameState, timerToZero, startGame}  }>
            {children}
        </GameEngineContext.Provider>
    );
}

export const useGameEngine = () => {
    const context = useContext(GameEngineContext);

    if(context === undefined){
        throw new Error ("useGameEngine must be used within a GameEngineProvider")
    }

    return context;
}