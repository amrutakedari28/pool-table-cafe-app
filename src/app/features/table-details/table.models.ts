import { MenuItem } from '../../core/services/menu';

export interface OrderItem {
    menuItem: MenuItem;
    quantity: number;
    price: number; // Editable Price (Defaults to menuItem.price)
}
