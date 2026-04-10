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

    constructor(private actions$: Actions, private http: HttpClient) { }
}