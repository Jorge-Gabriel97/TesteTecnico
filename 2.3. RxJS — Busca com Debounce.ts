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

    constructor(private apiService: ApiService) { }
}