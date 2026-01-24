export const Constant = {
    emailRegex:
        /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
    passwordRegex: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,16}$/,
    phoneNumberRegex: /^\D?(\d{3})\D?\D?(\d{3})\D?(\d{4})$/,
    zipCode: /^(?!0{5})(\d{5})(?!-?0{4})(-?\d{4})?$/,
    nameRegex: /^[a-zA-Z ,.'-]+$/,
    webDomainName: /^(?!-)[A-Za-z0-9-]+([\-\.]{1}[a-z0-9]+)*\.[A-Za-z]{2,6}$/,
    schoolGrades: /^([Kk0-9]+)-([0-9]+)$/,
    imagePlaceholder: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik0xMDAgNjBDODguOTUgNjAgODAgNjguOTUgODAgODBTODguOTUgMTAwIDEwMCAxMDBTMTIwIDkxLjA1IDEyMCA4MFMxMTEuMDUgNjAgMTAwIDYwWk0xMDAgODVDOTUuMDMgODUgOTEgODAuOTcgOTEgNzZTOTUuMDMgNjcgMTAwIDY3UzEwOSA3MS4wMyAxMDkgNzZTMTA0Ljk3IDg1IDEwMCA4NVpNMTUwIDQwSDUwQzQwLjcgNDAgMzMgNDcuNyAzMyA1N1YxNDNDMzMgMTUyLjMgNDAuNyAxNjAgNTAgMTYwSDE1MEMxNTkuMyAxNjAgMTY3IDE1Mi4zIDE2NyAxNDNWNTdDMTY3IDQ3LjcgMTU5LjMgNDAgMTUwIDQwWk0xNTAgMTQzSDUwVjEwNkwxMDAuNSA2OS41TDE1MCA5OS41VjE0M1oiIGZpbGw9IiNDQ0NDQ0MiLz4KPHN2Zz4K',
};
