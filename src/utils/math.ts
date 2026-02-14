/* Takes a max and min and returns a random integer between the two */
export function randInt(min: number, max: number) : number{
    min = Math.ceil(min);
    max = Math.floor(max)

    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/* shuffles an array using the Fisher-Yates shuffle*/
export function shuffleArray(array: any[]){
    let m = array.length, t, i;

    while(m){
        i = Math.floor(Math.random() * m--);
        t=array[m];
        array[m] = array[i];
        array[i] = t
    }
    
  return array;
}