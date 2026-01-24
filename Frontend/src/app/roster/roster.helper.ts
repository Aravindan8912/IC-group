export const ImportHeadersKeyValueForRosterImport: { [key: string]: string } = {
    Name: 'name',
    Email: 'email',
    Role: 'role',
    'Phone Number': 'phoneNumber',
    Type: 'staffType',
    Position: 'staffPosition',
    'Room Number': 'roomNumber',
    'I.D. Number': 'idNumber',
    'Radio (Y/N)': 'haveRadio',
};

export type RosterImport = {
    name: string;
    email: string;
    role: string;
    phoneNumber: string;
    staffType: string;
    staffPosition: string;
    roomNumber: string;
};
