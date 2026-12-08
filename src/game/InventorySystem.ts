import { InventoryItem } from './types';

export class InventorySystem {
  public items: InventoryItem[] = [
    {
      id: 'senter',
      name: 'Senter Siswa',
      description: 'Senter LED untuk menerangi koridor gelap. Tekan F untuk menyalakan/mematikan.',
      category: 'tool',
      icon: 'flashlight',
      quantity: 1,
    },
  ];

  public reset(): void {
    this.items = [
      {
        id: 'senter',
        name: 'Senter Siswa',
        description: 'Senter LED untuk menerangi koridor gelap. Tekan F untuk menyalakan/mematikan.',
        category: 'tool',
        icon: 'flashlight',
        quantity: 1,
      },
    ];
  }

  public addItem(item: InventoryItem): void {
    const existing = this.items.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      this.items.push({ ...item });
    }
  }

  public hasItem(id: string): boolean {
    return this.items.some((i) => i.id === id && i.quantity > 0);
  }

  public getItem(id: string): InventoryItem | undefined {
    return this.items.find((i) => i.id === id);
  }

  public loadItems(saved: InventoryItem[]): void {
    if (Array.isArray(saved) && saved.length > 0) {
      this.items = saved.map((i) => ({ ...i }));
    }
  }
}
