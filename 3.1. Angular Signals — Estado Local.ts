import { Component, signal, computed, effect, output } from '@angular/core';

interface ItemCarrinho { id: number; preco: number; quantidade: number; }

@Component({ /* ... */ })
export class CarrinhoComponent {
    // Signal para a lista
    itens = signal<ItemCarrinho[]>([]);

    // Computed para o total (recalcula automaticamente)
    total = computed(() =>
        this.itens().reduce((acc, item) => acc + (item.quantidade * item.preco), 0)
    );

    // Output moderno do Angular 17+
    totalMudou = output<number>();

    constructor() {
        // Emite o output sempre que o 'total' mudar reativamente
        effect(() => {
            this.totalMudou.emit(this.total());
        });
    }

    adicionarItem(novoItem: ItemCarrinho) {
        this.itens.update(atuais => [...atuais, novoItem]);
    }

    removerItem(id: number) {
        this.itens.update(atuais => atuais.filter(item => item.id !== id));
    }
}