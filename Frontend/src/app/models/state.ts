export class State {
    abbr!: string;
    name!: string;
    capital!: string;
    tax!: number;

    static empty(): State {
        const state = new State();
        state.abbr = '';
        state.name = '';
        state.capital = '';
        state.tax = 0;
        return state;
    }
}
