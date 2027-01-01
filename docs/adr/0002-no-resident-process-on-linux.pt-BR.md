# No Linux, tudo roda dentro do gnome-shell

[English](0002-no-resident-process-on-linux.md)

A extensão não cria processo residente nem usa dependência npm em runtime: leitura de disco, D-Bus e rede acontecem dentro do `gnome-shell`, com poll só enquanto a parte da UI que precisa está visível. Processo curto só por ação do usuário (`git`, `gh`, `tar`) ou pelo hook dos assistentes. O produto nasceu como alternativa leve a um app que custava centenas de MB, então RAM e processos extras são o custo que ele existe para evitar.

A única exceção é o Spotify Soloist (ADR-0008), filho da extensão, que liga só quando o usuário toca algo e desliga por ociosidade, ao desconectar e no `disable()`.

## Consequências

Erro não tratado derruba o shell inteiro, não um processo à parte: falha de rede ou leitura vira aviso, nunca exceção que sobe, e todo sinal, timer e patch feito no `enable()` precisa ser desfeito no `disable()`.
