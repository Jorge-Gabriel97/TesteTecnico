# 📘 Boas Práticas: TypeScript, Angular e Gerenciamento de Estado

> Guia de referência com exemplos práticos de refatoração, reatividade, performance e arquitetura de estado em aplicações Angular modernas.

---

## 📑 Sumário

- [1. TypeScript e Qualidade de Código](#1-typescript-e-qualidade-de-código)
  - [1.1 Refatoração com Clean Code](#11-refatoração-com-clean-code)
  - [1.2 Generics e Tipos Utilitários](#12-generics-e-tipos-utilitários)
- [2. Angular — Fundamentos e Reatividade](#2-angular--fundamentos-e-reatividade)
  - [2.1 Change Detection e OnPush](#21-change-detection-e-onpush)
  - [2.2 RxJS — Eliminando Subscriptions Aninhadas](#22-rxjs--eliminando-subscriptions-aninhadas)
  - [2.3 RxJS — Busca com Debounce](#23-rxjs--busca-com-debounce)
  - [2.4 Performance com OnPush e trackBy](#24-performance-com-onpush-e-trackby)
- [3. Gerenciamento de Estado](#3-gerenciamento-de-estado)
  - [3.1 Angular Signals — Estado Local](#31-angular-signals--estado-local)
  - [3.2 NgRx — Arquitetura To-do](#32-ngrx--arquitetura-to-do)

---

## 1. TypeScript e Qualidade de Código

### 1.1 Refatoração com Clean Code

**Problemas comuns no código original:**

- Uso excessivo do tipo `any`, que anula as vantagens do TypeScript
- Loops manuais (`for`) onde métodos de array seriam mais legíveis
- Lógicas de retorno booleano redundantes (`if (x > 0) return true else return false`)

**Solução:** tipar os dados com interfaces e utilizar métodos imutáveis do JavaScript moderno.

```typescript
export interface Produto {
  id: number;
  descricao: string;
  quantidadeEstoque: number;
}

export class Verdureira {
  private produtos: Produto[] = [
    { id: 1, descricao: 'Maçã', quantidadeEstoque: 20 },
    { id: 2, descricao: 'Laranja', quantidadeEstoque: 0 },
    { id: 3, descricao: 'Limão', quantidadeEstoque: 20 }
  ];

  getDescricaoProduto(produtoId: number): string | undefined {
    const produto = this.produtos.find(p => p.id === produtoId);
    if (!produto) return undefined;
    return `${produto.id} - ${produto.descricao} (${produto.quantidadeEstoque}x)`;
  }

  hasEstoqueProduto(produtoId: number): boolean {
    const produto = this.produtos.find(p => p.id === produtoId);
    return !!produto && produto.quantidadeEstoque > 0;
  }
}
```

**Melhorias aplicadas:**
- ✅ Interface `Produto` define o contrato de dados
- ✅ `.find()` substitui o loop `for` tradicional
- ✅ Retorno booleano simplificado com `!!produto && ...`
- ✅ Propriedade protegida com `private`

---

### 1.2 Generics e Tipos Utilitários

Usando **Generics**, é possível criar funções reutilizáveis e fortemente tipadas para qualquer tipo de dado.

```typescript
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
```

**Exemplo de uso:**

```typescript
interface Usuario { id: number; nome: string; ativo: boolean; }

const resultado = filtrarEPaginar(
  usuarios,
  (usuario) => usuario.ativo,
  { pagina: 1, tamanho: 2 }
);
// { itens: [{ id: 1, nome: 'João', ativo: true }, ...], total: 2 }
```

---

## 2. Angular — Fundamentos e Reatividade

### 2.1 Change Detection e OnPush

**O problema:** A estratégia `OnPush` só atualiza a view quando a referência de um `@Input()` muda ou quando um evento é disparado pelo template. Observables inscritos manualmente e `setInterval` **não notificam o Angular automaticamente**.

**A solução:** injetar `ChangeDetectorRef` e chamar `markForCheck()` manualmente.

```typescript
export class AppComponent implements OnInit, OnDestroy {
  texto: string;
  contador = 0;
  subscriptionBuscarPessoa: Subscription;
  private intervalId: any;

  constructor(
    private readonly pessoaService: PessoaService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptionBuscarPessoa = this.pessoaService.buscarPorId(1).subscribe((pessoa) => {
      this.texto = `Nome: ${pessoa.nome}`;
      this.cdr.markForCheck(); // ✅ Notifica o Angular
    });

    this.intervalId = setInterval(() => {
      this.contador++;
      this.cdr.markForCheck(); // ✅ Notifica o Angular
    }, 1000);
  }

  ngOnDestroy(): void {
    this.subscriptionBuscarPessoa?.unsubscribe();
    clearInterval(this.intervalId);
  }
}
```

---

### 2.2 RxJS — Eliminando Subscriptions Aninhadas

Fazer `subscribe` dentro de `subscribe` é um **anti-pattern** que:
- Dificulta o rastreamento do fluxo de dados
- Causa **memory leaks**

**Solução:** usar o operador `switchMap`, que achata os observables e cancela a requisição anterior caso uma nova emissão ocorra.

```typescript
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
```

---

### 2.3 RxJS — Busca com Debounce

Implementação de uma busca reativa com `debounce`, cancelamento de requisições anteriores e tratamento de erros:

```typescript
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
    distinctUntilChanged(),      // Só dispara se o texto mudou
    tap(() => this.carregando = true),
    switchMap(termo => this.apiService.buscar(termo).pipe(
      catchError(() => of([]))   // Previne que o observable morra em erro
    )),
    tap(() => this.carregando = false)
  );

  constructor(private apiService: ApiService) {}
}
```

**Operadores utilizados:**

| Operador | Função |
|---|---|
| `debounceTime(500)` | Aguarda 500ms de inatividade antes de disparar |
| `distinctUntilChanged()` | Ignora emissões com valor igual ao anterior |
| `switchMap` | Cancela a requisição anterior e inicia uma nova |
| `catchError` | Evita que o observable quebre em caso de erro |

---

### 2.4 Performance com OnPush e trackBy

**Por que usar `trackBy` (ou `track` no Angular 17+)?**

Sem `trackBy`, ao atualizar o array o Angular **destrói e recria todos os elementos do DOM**, mesmo os que não mudaram. Com `trackBy`, ele rastreia o ID único e atualiza apenas o item alterado.

```html
<!-- Angular 17+ com sintaxe moderna -->
@for (item of itens; track item.id) {
  <li>{{ item.nome }}</li>
}
```

**Comparativo de estratégias de Change Detection:**

| Estratégia | Comportamento |
|---|---|
| `Default` | Verifica todos os componentes a cada evento da aplicação |
| `OnPush` | Só verifica quando a referência do `@Input()` muda ou evento interno ocorre |

> ⚠️ Com a estratégia `Default`, qualquer clique ou `setTimeout` na aplicação dispara a verificação em **todos os itens da lista**, causando lentidão severa em listas grandes.

---

## 3. Gerenciamento de Estado

### 3.1 Angular Signals — Estado Local

Signals são ideais para estado síncrono da UI, sem a necessidade do RxJS.

```typescript
import { Component, signal, computed, effect, output } from '@angular/core';

interface ItemCarrinho { id: number; preco: number; quantidade: number; }

@Component({ /* ... */ })
export class CarrinhoComponent {
  itens = signal<ItemCarrinho[]>([]);

  total = computed(() =>
    this.itens().reduce((acc, item) => acc + (item.quantidade * item.preco), 0)
  );

  totalMudou = output<number>();

  constructor() {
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
```

**Conceitos-chave:**

| Conceito | Descrição |
|---|---|
| `signal()` | Estado reativo primitivo |
| `computed()` | Valor derivado que recalcula automaticamente |
| `effect()` | Efeito colateral disparado quando um signal muda |
| `output()` | Forma moderna de emitir eventos (Angular 17+) |

---

### 3.2 NgRx — Arquitetura To-do

Arquitetura base usando as funções modernas do NgRx, organizada em 4 camadas:

#### Actions

```typescript
export const loadTodos = createAction('[Todo Page] Load Todos');
export const loadTodosSuccess = createAction('[Todo API] Load Todos Success', props<{ todos: Todo[] }>());
export const loadTodosError = createAction('[Todo API] Load Todos Error', props<{ error: string }>());
export const toggleTodoComplete = createAction('[Todo Page] Toggle Complete', props<{ id: number }>());
```

#### Reducer

```typescript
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
```

#### Selectors

```typescript
export const selectTodoState = createFeatureSelector<TodoState>('todos');
export const selectAllTodos = createSelector(selectTodoState, state => state.todos);
export const selectPendingTodos = createSelector(selectAllTodos, todos => todos.filter(t => !t.completed));
```

#### Effects

```typescript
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
```

**Fluxo NgRx:**

```
Component → dispatch(Action) → Effect → API → Success/Error Action → Reducer → Store → Selector → Component
```

---

## 📌 Referências

- [Angular Docs](https://angular.dev)
- [RxJS Docs](https://rxjs.dev)
- [NgRx Docs](https://ngrx.io)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)