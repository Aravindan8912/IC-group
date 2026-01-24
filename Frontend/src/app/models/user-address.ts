export class UserAddress {
    id!: number;
    addressLine1 = '';
    addressLine2: string | null = null;
    city = '';
    state = '';
    zip = '';

    get fullAddress(): string {
        return [
            this.addressLine2 ? [this.addressLine1, this.addressLine2].join(', ') : this.addressLine1,
            this.city,
            this.state,
            this.zip,
        ].join(', ');
    }
}
