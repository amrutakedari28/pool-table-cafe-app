import { Injectable } from '@angular/core';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private menu: MenuItem[] = [
    // HOT COFFEE
    { id: '1', name: 'Hot Coffee', price: 49, category: 'Hot Coffee' },
    { id: '2', name: 'Vanilla', price: 59, category: 'Hot Coffee' },
    { id: '3', name: 'Hazelnut', price: 59, category: 'Hot Coffee' },
    { id: '4', name: 'Mocha', price: 59, category: 'Hot Coffee' },
    { id: '5', name: 'Caramel', price: 79, category: 'Hot Coffee' },

    // COLD COFFEE
    { id: '6', name: 'Classic', price: 89, category: 'Cold Coffee' },
    { id: '7', name: 'Vanilla', price: 109, category: 'Cold Coffee' },
    { id: '8', name: 'Hazelnut', price: 109, category: 'Cold Coffee' },
    { id: '9', name: 'Mocha', price: 109, category: 'Cold Coffee' },
    { id: '10', name: 'Caramel', price: 119, category: 'Cold Coffee' },
    { id: '11', name: 'Java Chips', price: 159, category: 'Cold Coffee' },
    { id: '12', name: 'Brownie', price: 159, category: 'Cold Coffee' },

    // HOT CHOCOLATE
    { id: '13', name: 'Classic', price: 109, category: 'Hot Chocolate' },
    { id: '14', name: 'Double', price: 119, category: 'Hot Chocolate' },
    { id: '15', name: 'Hazelnut', price: 149, category: 'Hot Chocolate' },
    { id: '16', name: 'Irish', price: 159, category: 'Hot Chocolate' },
    { id: '17', name: 'Brownie', price: 159, category: 'Hot Chocolate' },

    // SHAKES
    { id: '18', name: 'Oreo', price: 149, category: 'Shakes' },
    { id: '19', name: 'Chocolate', price: 149, category: 'Shakes' },
    { id: '20', name: 'Kitkat', price: 159, category: 'Shakes' },
    { id: '21', name: 'Brownie', price: 179, category: 'Shakes' },
    { id: '22', name: 'Eclairs Chocolate', price: 179, category: 'Shakes' },
    { id: '23', name: 'Blue berry cheesecake', price: 199, category: 'Shakes' },
    { id: '24', name: 'Strawberry cheesecake', price: 199, category: 'Shakes' },

    // MOJITO
    { id: '25', name: 'Mint', price: 109, category: 'Mojito' },
    { id: '26', name: 'Strawberry', price: 109, category: 'Mojito' },
    { id: '27', name: 'Lemon Iced Tea', price: 109, category: 'Mojito' },
    { id: '28', name: 'Cranberry Iced Tea', price: 109, category: 'Mojito' },
    { id: '29', name: 'Greenapple', price: 119, category: 'Mojito' },
    { id: '30', name: 'Watermelon', price: 119, category: 'Mojito' },
    { id: '31', name: 'Bluelagoon', price: 129, category: 'Mojito' },
    { id: '32', name: 'Kaccha Aam', price: 139, category: 'Mojito' },
    { id: '33', name: 'Kiwi Pineapple', price: 149, category: 'Mojito' },

    // SANDWICHES
    { id: '34', name: 'Corn Garlic Sandwich', price: 80, category: 'Sandwiches' },
    { id: '35', name: 'Veg Cheese Sandwich', price: 80, category: 'Sandwiches' },
    { id: '36', name: 'Corn Cheese Sandwich', price: 90, category: 'Sandwiches' },
    { id: '37', name: 'Neapolitan Sandwich', price: 80, category: 'Sandwiches' },
    { id: '38', name: 'Neapolitan Cheese', price: 90, category: 'Sandwiches' }, // Shortened name in menu
    { id: '39', name: 'Bombay Masala Cheese', price: 90, category: 'Sandwiches' },
    { id: '40', name: 'Club Sandwich', price: 140, category: 'Sandwiches' },
    { id: '41', name: 'Junglee Sandwich', price: 160, category: 'Sandwiches' },

    // BURGERS (VEG)
    { id: '42', name: 'Aloo Tikki Burger', price: 70, category: 'Burgers (Veg)' },
    { id: '43', name: 'Veg Burger', price: 80, category: 'Burgers (Veg)' },
    { id: '44', name: 'Cheese Blast Veg Burger', price: 110, category: 'Burgers (Veg)' },

    // BURGERS (NON-VEG)
    { id: '45', name: 'Chicken Burger', price: 100, category: 'Burgers (Non-Veg)' },
    { id: '46', name: 'Chicken Cheese Burger', price: 120, category: 'Burgers (Non-Veg)' },
    { id: '47', name: 'Spicy Chicken Wing Burger', price: 150, category: 'Burgers (Non-Veg)' },

    // FINGER FOOD (VEG)
    { id: '48', name: 'Onion Rings', price: 100, category: 'Finger Food (Veg)' },
    { id: '49', name: 'Cheesy Pizza Fingers', price: 110, category: 'Finger Food (Veg)' },
    { id: '50', name: 'Cheese & Jalapeno Poppers', price: 110, category: 'Finger Food (Veg)' },

    // FINGER FOOD (NON-VEG)
    { id: '51', name: 'Chicken Popcorn', price: 100, category: 'Finger Food (Non-Veg)' },
    { id: '52', name: 'Crispy Chicken Fries', price: 110, category: 'Finger Food (Non-Veg)' },
    { id: '53', name: 'Chilli Garlic Chicken Fingers', price: 120, category: 'Finger Food (Non-Veg)' },

    // FRIES
    { id: '54', name: 'Salted Fries', price: 70, category: 'Fries' },
    { id: '55', name: 'Peri-Peri Fries', price: 80, category: 'Fries' },
    { id: '56', name: 'Cheesy Fries', price: 100, category: 'Fries' },

    // MAGGI SPECIALS
    { id: '57', name: 'Plain Maggi', price: 50, category: 'Maggi Specials' },
    { id: '58', name: 'Veg Maggi', price: 70, category: 'Maggi Specials' },
    { id: '59', name: 'Cheese Maggi', price: 100, category: 'Maggi Specials' },
    { id: '60', name: 'Peri-Peri Maggi', price: 120, category: 'Maggi Specials' },
    { id: '61', name: 'Corn Cheese Maggi', price: 130, category: 'Maggi Specials' }
  ];

  getMenu(): MenuItem[] {
    return this.menu;
  }

  getCategories(): string[] {
    // Dynamically get unique categories
    return [...new Set(this.menu.map(item => item.category))];
  }
}
