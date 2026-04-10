1.1. RefatoraçãoO código original possui vários problemas: uso excessivo do tipo any (que anula as vantagens do TypeScript), loops manuais (for) onde métodos de array seriam mais legíveis, e lógicas de retorno booleanas redundantes (if (x > 0) return true else return false).Aplicando princípios de Clean Code, podemos tipar os dados corretamente e utilizar os métodos imutáveis do JavaScript moderno:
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
1.2. Generics e Tipos Utilitários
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

Angular — Fundamentos e Reatividade
2.1. Change Detection e OnPush
O Problema: A estratégia OnPush instrui o Angular a só atualizar a view quando a referência de um @Input() muda ou quando um evento é disparado pelo próprio template. Observables inscritos manualmente (subscribe) e funções assíncronas como setInterval não notificam o Angular automaticamente sob o OnPush.
A Correção: Precisamos injetar o ChangeDetectorRef e avisar o Angular manualmente usando markForCheck().
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, OnDestroy } from '@angular/core';

export class AppComponent implements OnInit, OnDestroy {
  texto: string;
  contador = 0;
  subscriptionBuscarPessoa: Subscription;
  private intervalId: any;

  constructor(
    private readonly pessoaService: PessoaService,
    private cdr: ChangeDetectorRef // Injetando o detector
  ) {}

  ngOnInit(): void {
    this.subscriptionBuscarPessoa = this.pessoaService.buscarPorId(1).subscribe((pessoa) => {
      this.texto = `Nome: ${pessoa.nome}`;
      this.cdr.markForCheck(); // Avisa o Angular que a view precisa ser atualizada
    });

    this.intervalId = setInterval(() => {
      this.contador++;
      this.cdr.markForCheck(); // Avisa o Angular sobre o contador
    }, 1000);
  }

  ngOnDestroy(): void {
    this.subscriptionBuscarPessoa?.unsubscribe();
    clearInterval(this.intervalId);
  }
}
2.2. RxJS — Eliminando Subscriptions Aninhadas
Fazer subscribe dentro de subscribe é um anti-pattern que dificulta seguir o fluxo de dados e causa memory leaks. O ideal é transformar os dados usando operadores de achatamento (flattening).
Operador escolhido: switchMap. Ele cancela a requisição anterior se uma nova emissão acontecer, garantindo que o fluxo siga perfeitamente da origem ao destino final.

ngOnInit(): void {
  const pessoaId = 1;

  this.pessoaService.buscarPorId(pessoaId).pipe(
    switchMap(pessoa => 
      this.pessoaService.buscarQuantidadeFamiliares(pessoaId).pipe(
        map(qtd => `Nome: ${pessoa.nome} | familiares: ${qtd}`)
      )
    )
  ).subscribe(textoFinal => {
    this.texto = textoFinal;
  });
}

2.3. RxJS — Busca com Debounce
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { catchError, debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs/operators';
import { Observable, of } from 'rxjs';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-busca',
  standalone: true,
  imports: [ReactiveFormsModule, AsyncPipe],
  template: `
    <input [formControl]="buscaControl" placeholder="Buscar usuário..." />
    
    @if (carregando) {
      <p>Carregando...</p>
    }

    @if (resultados$ | async; as resultados) {
      <ul>
        @for (item of resultados; track item.id) {
          <li>{{ item.nome }}</li>
        }
      </ul>
    }
  `
})
export class BuscaComponent {
  buscaControl = new FormControl('');
  carregando = false;
  
  resultados$: Observable<any[]> = this.buscaControl.valueChanges.pipe(
    debounceTime(500),           // Aguarda 500ms após parar de digitar
    distinctUntilChanged(),      // Só dispara se o texto for diferente do anterior
    tap(() => this.carregando = true),  // Indica loading
    switchMap(termo => this.apiService.buscar(termo).pipe( // Cancela requisição anterior
      catchError(() => of([]))   // Previne que o observable morra em caso de erro
    )),
    tap(() => this.carregando = false)
  );

  constructor(private apiService: ApiService) {}
}

2.4. Performance — OnPush e trackBy
Por que usar trackBy? O DOM é caro para ser manipulado. Sem trackBy (ou track no Angular 17+), se a matriz mudar, o Angular destrói e recria todos os elementos HTML da lista. Com trackBy, ele rastreia o ID único do item e atualiza apenas o elemento específico que sofreu alteração no estado. No Angular 17, isso é nativo usando a sintaxe @for (item of itens; track item.id).
Impacto do OnPush: Reduz drasticamente os ciclos de detecção. O componente da lista só será reavaliado se a referência do array principal mudar, ignorando eventos globais.
Impacto da estratégia Default: Se você clicar em qualquer lugar da tela, digitar em um input não relacionado, ou se um setTimeout disparar na aplicação, o Angular vai verificar todos os centenas de itens da lista para ver se eles mudaram. Isso causaria engasgos e lentidão severa.

Gerenciamento de Estado
3.1. Angular Signals — Estado Local
Signals são perfeitos para seguir o fluxo reativo sem depender do RxJS para estados síncronos da UI.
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
3.2. NgRx (Estrutura To-do)
Aqui demonstramos a arquitetura base usando as funções modernas do NgRx.
// 1. ACTIONS
export const loadTodos = createAction('[Todo Page] Load Todos');
export const loadTodosSuccess = createAction('[Todo API] Load Todos Success', props<{ todos: Todo[] }>());
export const loadTodosError = createAction('[Todo API] Load Todos Error', props<{ error: string }>());
export const toggleTodoComplete = createAction('[Todo Page] Toggle Complete', props<{ id: number }>());

// 2. REDUCER
export interface TodoState {
  todos: Todo[];
  loading: boolean;
  error: string | null;
}

const initialState: TodoState = { todos: [], loading: false, error: null };

export const todoReducer = createReducer(
  initialState,
  on(loadTodos, state => ({ ...state, loading: true })),
  on(loadTodosSuccess, (state, { todos }) => ({ ...state, loading: false, todos })),
  on(loadTodosError, (state, { error }) => ({ ...state, loading: false, error })),
  on(toggleTodoComplete, (state, { id }) => ({
    ...state,
    todos: state.todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
  }))
);

// 3. SELECTORS
export const selectTodoState = createFeatureSelector<TodoState>('todos');
export const selectAllTodos = createSelector(selectTodoState, state => state.todos);
export const selectPendingTodos = createSelector(selectAllTodos, todos => todos.filter(t => !t.completed));

// 4. EFFECTS
@Injectable()
export class TodoEffects {
  loadTodos$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadTodos),
      switchMap(() =>
        this.http.get<Todo[]>('https://api.exemplo.com/todos').pipe(
          map(todos => loadTodosSuccess({ todos })),
          catchError(error => of(loadTodosError({ error: error.message })))
        )
      )
    )
  );

  constructor(private actions$: Actions, private http: HttpClient) {}
}