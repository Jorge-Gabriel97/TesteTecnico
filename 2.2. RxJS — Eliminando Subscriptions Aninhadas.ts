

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