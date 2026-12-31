import type {Catalog} from './catalog.types.js';

export const pt: Catalog = {
    common: {
        back: 'Voltar',
        cancel: 'Cancelar',
    },
    format: {
        weekdays: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
        weekdaysLong: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
        months: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
        date: (weekday, day, month) => `${weekday}, ${day} ${month}`,
        dayMonth: (day, month) => `${day}/${month}`,
        hour: hour => `${hour}h`,
        now: 'agora',
        inMinutes: n => `Em ${n} min`,
        seconds: n => `${n} s`,
        minutes: n => `${n} min`,
        hours: n => `${n} h`,
        hoursMinutes: (hours, minutes) => `${hours} h ${minutes} min`,
        days: n => `${n} d`,
        daysHours: (days, hours) => `${days} d ${hours} h`,
    },
    meters: {
        wasReset: 'Reiniciada',
        resetsIn: duration => `Reinicia em ${duration}`,
        resetsOn: (weekday, clock) => `Reinicia ${weekday}, ${clock}`,
    },
};
