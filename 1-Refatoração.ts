

// 1. Criamos uma interface para definir o contrato de dados
export interface Produto {
    id: number;
    descricao: string;
    quantidadeEstoque: number;
}

export class Verdureira {
    // 2. Protegemos a propriedade e inferimos a tipagem
    private produtos: Produto[] = [
        { id: 1, descricao: 'Maçã', quantidadeEstoque: 20 },
        { id: 2, descricao: 'Laranja', quantidadeEstoque: 0 },
        { id: 3, descricao: 'Limão', quantidadeEstoque: 20 }
    ];

    getDescricaoProduto(produtoId: number): string | undefined {
        // 3. Uso do .find() no lugar do for() tradicional
        const produto = this.produtos.find(p => p.id === produtoId);

        if (!produto) return undefined;

        return `${produto.id} - ${produto.descricao} (${produto.quantidadeEstoque}x)`;
    }

    hasEstoqueProduto(produtoId: number): boolean {
        const produto = this.produtos.find(p => p.id === produtoId);
        // 4. Retorno booleano simplificado e direto
        return !!produto && produto.quantidadeEstoque > 0;
    }
}