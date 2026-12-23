
// ATUGONZA CRAFT 3D - INVENTORY SYSTEM

export class Inventory {
  constructor() {
    this.slots = Array.from({ length: 36 }, () => null);
    this.hotbarSize = 9;
    this.selectedSlot = 0;

    this.recipes = {
      planks: {
        ingredients: { wood: 1 },
        output: { item: "planks", amount: 4 }
      },

      sticks: {
        ingredients: { planks: 2 },
        output: { item: "sticks", amount: 4 }
      },

      crafting_table: {
        ingredients: { planks: 4 },
        output: { item: "crafting_table", amount: 1 }
      },

      wooden_pickaxe: {
        ingredients: { planks: 3, sticks: 2 },
        output: { item: "wooden_pickaxe", amount: 1 }
      },

      wooden_sword: {
        ingredients: { planks: 2, sticks: 1 },
        output: { item: "wooden_sword", amount: 1 }
      }
    };
  }

  addItem(item, amount = 1) {
    if (!item || amount <= 0) return false;

    // First fill existing stacks.
    for (const slot of this.slots) {
      if (slot && slot.item === item && slot.amount < 64) {
        const space = 64 - slot.amount;
        const added = Math.min(space, amount);

        slot.amount += added;
        amount -= added;

        if (amount === 0) return true;
      }
    }

    // Then use empty slots.
    for (let i = 0; i < this.slots.length; i++) {
      if (!this.slots[i]) {
        const added = Math.min(64, amount);

        this.slots[i] = {
          item,
          amount: added
        };

        amount -= added;

        if (amount === 0) return true;
      }
    }

    return false;
  }

  removeItem(item, amount = 1) {
    if (!item || amount <= 0) return false;

    if (this.countItem(item) < amount) {
      return false;
    }

    for (let i = this.slots.length - 1; i >= 0; i--) {
      const slot = this.slots[i];

      if (slot && slot.item === item) {
        const removed = Math.min(slot.amount, amount);

        slot.amount -= removed;
        amount -= removed;

        if (slot.amount === 0) {
          this.slots[i] = null;
        }

        if (amount === 0) return true;
      }
    }

    return true;
  }

  countItem(item) {
    return this.slots.reduce((total, slot) => {
      if (slot && slot.item === item) {
        return total + slot.amount;
      }

      return total;
    }, 0);
  }

  getSlot(index) {
    if (index < 0 || index >= this.slots.length) {
      return null;
    }

    return this.slots[index];
  }

  selectSlot(index) {
    if (
      Number.isInteger(index) &&
      index >= 0 &&
      index < this.hotbarSize
    ) {
      this.selectedSlot = index;
      return true;
    }

    return false;
  }

  getSelectedItem() {
    return this.slots[this.selectedSlot];
  }

  craft(recipeName) {
    const recipe = this.recipes[recipeName];

    if (!recipe) return false;

    // Check all ingredients before removing anything.
    for (const [item, amount] of Object.entries(recipe.ingredients)) {
      if (this.countItem(item) < amount) {
        return false;
      }
    }

    // Remove ingredients.
    for (const [item, amount] of Object.entries(recipe.ingredients)) {
      this.removeItem(item, amount);
    }

    // Add crafted item.
    const result = this.addItem(
      recipe.output.item,
      recipe.output.amount
    );

    if (!result) {
      // Restore ingredients if there is no inventory space.
      for (const [item, amount] of Object.entries(recipe.ingredients)) {
        this.addItem(item, amount);
      }

      return false;
    }

    return true;
  }

  getHotbar() {
    return this.slots.slice(0, this.hotbarSize);
  }

  clear() {
    this.slots = Array.from({ length: 36 }, () => null);
    this.selectedSlot = 0;
  }

  save() {
    return {
      slots: this.slots.map(slot =>
        slot ? { ...slot } : null
      ),
      selectedSlot: this.selectedSlot
    };
  }

  load(data) {
    if (!data || !Array.isArray(data.slots)) {
      return false;
    }

    this.slots = Array.from({ length: 36 }, (_, index) => {
      const slot = data.slots[index];

      if (
        !slot ||
        typeof slot.item !== "string" ||
        !Number.isInteger(slot.amount) ||
        slot.amount <= 0 ||
        slot.amount > 64
      ) {
        return null;
      }

      return {
        item: slot.item,
        amount: slot.amount
      };
    });

    this.selectSlot(data.selectedSlot ?? 0);
    return true;
  }
}
