O Problema: A estratégia OnPush instrui o Angular a só atualizar a view quando a referência de um @Input() muda ou quando um evento é disparado pelo próprio template.Observables inscritos manualmente(subscribe) e funções assíncronas como setInterval não notificam o Angular automaticamente sob o OnPush.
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
    ) { }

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