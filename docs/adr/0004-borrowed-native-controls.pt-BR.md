# Controles do sistema são os nativos emprestados

[English](0004-borrowed-native-controls.md)

Wi-Fi, Bluetooth, sliders de volume e brilho e o calendário na ilha são os atores do próprio GNOME Shell, tirados do Quick Settings ou do menu da data por `ActorLoan` e devolvidos na ordem original ao fechar. Reimplementar cada controle seria refazer a lógica do NetworkManager, BlueZ e afins e correr atrás de cada versão do shell; emprestado, o comportamento é o do sistema.

A exceção é o Mixer, que fala direto com o `Gvc` porque o shell não tem controle de volume por app.

## Consequências

O tema do usuário restiliza o widget nativo, então todo widget emprestado precisa de toda propriedade visual no CSS do Frodo. Mexer nesses atores depende de API privada do shell (ADR-0003).

Quando o idioma do Frodo é diferente do idioma do computador, o texto fixo do controle é trocado pelo do catálogo enquanto está emprestado e volta ao original na devolução (`shared/ui/native-labels.ts`). A lista de frases conhecidas acompanha a versão do shell.
