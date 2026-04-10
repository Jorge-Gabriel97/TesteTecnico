interface PaginaParams {
    pagina: number;
    tamanho: number;
}

interface Pagina<T> {
    itens: T[];
    total: number;
}

export function filtrarEPaginar<T>(
    data: T[],
    filterFn: (item: T) => boolean,
    params: PaginaParams
): Pagina<T> {
    const dadosFiltrados = data.filter(filterFn);
    const total = dadosFiltrados.length;

    const indiceInicio = (params.pagina - 1) * params.tamanho;
    const indiceFim = indiceInicio + params.tamanho;
    const itens = dadosFiltrados.slice(indiceInicio, indiceFim);

    return { itens, total };
}

// Demonstração de uso concreto:
interface Usuario { id: number; nome: string; ativo: boolean; }

const usuarios: Usuario[] = [
    { id: 1, nome: 'João', ativo: true },
    { id: 2, nome: 'Maria', ativo: false },
    { id: 3, nome: 'José', ativo: true },
];

const resultado = filtrarEPaginar(
    usuarios,
    (usuario) => usuario.ativo, // Filtra apenas ativos
    { pagina: 1, tamanho: 2 }   // Pega a primeira página com 2 itens
);
// Retorna: { itens: [{ id: 1, nome: 'João', ativo: true }, { id: 3, nome: 'José', ativo: true }], total: 2 }