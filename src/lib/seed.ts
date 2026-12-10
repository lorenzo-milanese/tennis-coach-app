// Esercizi e sessioni di esempio, gli stessi della web app (formato della web app).
import type { PwaDrill } from './importExport';

export const SAMPLE_DRILLS: PwaDrill[] = [
{id:"d10",n:"Mini-tennis nei quadrati",c:"Riscaldamento",l:"Base",g:"2–4",mat:"—",o:"Controllo",d:"Gli allievi palleggiano dentro i quadrati del servizio con colpi corti e morbidi, senza far rimbalzare la palla due volte. Si conta il palleggio più lungo della coppia.",v:["Più facile: palla depressurizzata.","Più difficile: solo rovesci, oppure solo colpi in back."],s:{p:[[60,150],[60,90]],b:[[56,148,56,94],[64,92,64,146]]}},
{id:"d1",n:"Dritto incrociato a bersaglio",c:"Dritto",l:"Intermedio",g:"1–4",mat:"Cesto, coni",o:"Precisione",d:"Il maestro alimenta dal centro della metà campo opposta. L’allievo colpisce di dritto incrociato verso la zona profonda vicino all’angolo, poi torna al centro della linea di fondo prima della palla successiva.",v:["Più facile: palla lenta e alta, bersaglio più grande.","Più difficile: alterna un colpo profondo e uno corto incrociato."],s:{c:[[60,70]],p:[[84,208]],b:[[60,70,84,208],[84,208,32,32]],z:[[22.5,14,28,34]]}},
{id:"d11",n:"Dritto inside-out",c:"Dritto",l:"Avanzato",g:"1–3",mat:"Cesto",o:"Spostamento",d:"La palla arriva sul lato del rovescio: l’allievo gira intorno alla palla e colpisce di dritto verso l’angolo opposto. Lavora su passi di aggiustamento e apertura delle spalle.",v:["Più facile: palla centrale, poco spostamento.","Più difficile: dopo l’inside-out, palla corta da attaccare."],s:{c:[[60,70]],p:[[40,208]],m:[[58,216,43,210]],b:[[60,70,40,208],[40,208,88,30]],z:[[69.5,14,28,34]]}},
{id:"d2",n:"Rovescio lungolinea in spostamento",c:"Rovescio",l:"Intermedio",g:"1–3",mat:"Cesto",o:"Spostamento laterale",d:"L’allievo parte dal centro della linea di fondo, si sposta verso il rovescio e colpisce lungolinea. Dopo il colpo recupera al centro con passi incrociati.",v:["Più facile: palla ferma vicino all’allievo.","Più difficile: alterna lungolinea e incrociato a chiamata del maestro."],s:{c:[[60,70]],p:[[38,206]],m:[[60,222,41,209]],b:[[60,70,38,206],[38,206,32,30]],z:[[22.5,14,24,34]]}},
{id:"d3",n:"Servizio a tre bersagli",c:"Servizio",l:"Tutti",g:"1–4",mat:"Coni, palle",o:"Precisione",d:"Tre coni nel quadrato di servizio: esterno, al corpo e al centro (sulla T). L’allievo serve dieci palle per bersaglio e segna quante colpiscono la zona del cono.",v:["Più facile: servizio dalla linea del servizio.","Più difficile: il maestro chiama il bersaglio durante il lancio di palla."],s:{p:[[66,232]],k:[[26,66],[42,68],[57,66]],b:[[66,232,26,66],[66,232,42,68],[66,232,57,66]],z:[[22.5,61.7,37.5,58.3]]}},
{id:"d7",n:"Risposta bloccata in profondità",c:"Risposta",l:"Intermedio",g:"2",mat:"—",o:"Profondità",d:"Un allievo serve, l’altro risponde con un movimento corto e bloccato cercando la zona profonda oltre la linea del servizio. Dieci risposte, poi si cambia ruolo.",v:["Più facile: secondo servizio lento.","Più difficile: risposta e subito attacco del primo colpo."],s:{p:[[44,7],[84,224]],b:[[44,7,76,168],[84,224,48,28]],z:[[22.5,14,75,26]]}},
{id:"d4",n:"Volée a rete: botta e risposta",c:"Rete",l:"Intermedio",g:"2",mat:"—",o:"Riflessi",d:"Due allievi a rete, uno per lato, a circa due metri dalla rete. Si scambiano volée senza far cadere la palla, prima piano e poi sempre più veloci.",v:["Più facile: una volée a testa con pausa.","Più difficile: un allievo indietreggia fino alla linea del servizio."],s:{p:[[52,140],[68,100]],b:[[50,138,64,103],[70,102,56,137]]}},
{id:"d12",n:"Approccio e volée",c:"Rete",l:"Intermedio",g:"1–4",mat:"Cesto",o:"Transizione a rete",d:"Il maestro alimenta una palla corta: l’allievo entra, colpisce l’approccio lungolinea e chiude a rete. Seconda palla di volée verso lo spazio libero.",v:["Più facile: approccio da fermo.","Più difficile: il maestro gioca un passante dopo l’approccio."],s:{c:[[60,70]],p:[[58,196],[62,146]],m:[[58,191,62,151]],b:[[60,70,58,196],[58,196,90,30]]}},
{id:"d8",n:"Smash dopo il pallonetto",c:"Rete",l:"Avanzato",g:"1–3",mat:"Cesto",o:"Spostamento all’indietro",d:"L’allievo parte a rete. Il maestro gioca un pallonetto: l’allievo arretra con passi laterali, colpisce lo smash verso un angolo e torna a toccare la rete.",v:["Più facile: pallonetti bassi e centrali.","Più difficile: pallonetti alternati sui due lati."],s:{c:[[60,22]],p:[[62,170]],m:[[60,146,61,165]],b:[[60,22,62,170],[62,170,32,36]]}},
{id:"d6",n:"Otto: incrociato e lungolinea",c:"Palleggio",l:"Avanzato",g:"2",mat:"—",o:"Costanza",d:"Un allievo gioca sempre lungolinea, l’altro sempre incrociato. La palla disegna un otto e chi gioca lungolinea corre da un lato all’altro. Si cambia ruolo ogni dieci colpi.",v:["Più facile: solo a metà campo.","Più difficile: dopo dieci colpi il punto è libero."],s:{p:[[36,212],[36,28]],m:[[40,222,80,222]],b:[[36,212,36,30],[36,28,84,210]]}},
{id:"d5",n:"Scatti a ventaglio",c:"Gambe",l:"Tutti",g:"1–6",mat:"Coni",o:"Rapidità",d:"Cinque coni a ventaglio intorno alla linea di fondo. L’allievo parte dal centro, tocca un cono e torna al centro, nell’ordine chiamato dal maestro. Tre serie, con recupero tra una e l’altra.",v:["Più facile: ordine fisso, da sinistra a destra.","Più difficile: con racchetta e colpo simulato su ogni cono."],s:{p:[[60,212]],k:[[24,214],[30,182],[60,180],[90,182],[96,214]],m:[[60,212,24,214],[60,212,30,182],[60,212,60,180],[60,212,90,182],[60,212,96,214]]}},
{id:"d9",n:"Re del campo",c:"Partita",l:"Tutti",g:"4–8",mat:"—",o:"Competizione",d:"Un allievo sta sul lato del re. Gli sfidanti entrano uno alla volta dall’altra parte e giocano un punto: chi vince il punto contro il re prende il suo posto.",v:["Più facile: punto iniziato con una palla del maestro.","Più difficile: lo sfidante deve vincere due punti di fila."],s:{p:[[60,46],[60,206],[76,236],[88,236],[100,236]],b:[[60,206,60,48]],z:[[10,11.5,100,108.5]]}}
];

export const SAMPLE_SESSIONS = [
  {
    name: 'Gruppo intermedi',
    note: 'Martedì · 4 allievi, campo 2',
    items: ['d10', 'd5', 'd1', 'd2', 'd4', 'd9'],
  },
  {
    name: 'Agonisti U14',
    note: 'Giovedì · 6 allievi, campi 1 e 2',
    items: ['d5', 'd6', 'd3', 'd7', 'd11', 'd8'],
  },
];

export const SAMPLE_FAVORITES = ['d1', 'd3', 'd6'];
