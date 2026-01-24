export type CustomData = {
    title: string;
    idNumber: string;
    radio: string;
    roomNumber: string;
    hireDate: string;
    departureDate: string;
};

export const createCustomData = (): CustomData => {
    return {
        title: '',
        idNumber: '',
        radio: '',
        roomNumber: '',
        hireDate: '',
        departureDate: '',
    };
};

export const defaultCustomData = createCustomData();
