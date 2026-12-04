import { faker } from '@faker-js/faker';
import { DEMO_USERS } from '../config/demo';
import type { CheckoutCustomer } from '../pages/CheckoutPage';

if (process.env.FAKER_SEED) {
    faker.seed(Number(process.env.FAKER_SEED));
}

export type CustomerCase = 'positive' | 'boundary' | 'negative' | 'empty';

export interface SyntheticCustomer extends CheckoutCustomer {
    email: string;
    case: CustomerCase;
    synthetic: true;
}

const alphanumeric = (length: number): string =>
    faker.string.alphanumeric({ length, casing: 'upper' }).replace(/[^A-Z0-9]/g, 'X');

function fakeEmail(firstName: string, lastName: string): string {
    const local = `${firstName}.${lastName}.${faker.string.alphanumeric(4)}`
        .toLowerCase()
        .replace(/[^a-z0-9.]/g, '');
    return `${local}@example.test`;
}

/**
 * Generates synthetic checkout customer data for positive, boundary, negative
 * and empty-input cases. No real customer data is used.
 */
export class UserFactory {
    static customer(caseType: CustomerCase = 'positive'): SyntheticCustomer {
        if (caseType === 'boundary') {
            return {
                firstName: 'A',
                lastName: 'Z',
                postalCode: 'AB12',
                email: 'a.z.0001@example.test',
                case: caseType,
                synthetic: true,
            };
        }

        if (caseType === 'negative') {
            return {
                firstName: 'Avery',
                lastName: 'Stone',
                postalCode: 'AB1',
                email: 'avery.stone@example.test',
                case: caseType,
                synthetic: true,
            };
        }

        if (caseType === 'empty') {
            return {
                firstName: '',
                lastName: '',
                postalCode: '',
                email: 'empty@example.test',
                case: caseType,
                synthetic: true,
            };
        }

        const firstName = faker.person.firstName();
        const lastName = faker.person.lastName();
        return {
            firstName,
            lastName,
            postalCode: alphanumeric(5),
            email: fakeEmail(firstName, lastName),
            case: caseType,
            synthetic: true,
        };
    }

    static validLogin(): { username: string; password: string } {
        return { ...DEMO_USERS.standard };
    }

    static lockedLogin(): { username: string; password: string } {
        return { ...DEMO_USERS.locked };
    }

    static invalidLogin(): { username: string; password: string } {
        return { username: DEMO_USERS.standard.username, password: `wrong-${Date.now()}` };
    }

    static uniqueUsername(prefix = 'synthetic'): string {
        return `${prefix}_${faker.string.alphanumeric(8).toLowerCase()}@example.test`;
    }
}
