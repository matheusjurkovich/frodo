import type {Catalog} from './catalog.types.js';

export const es: Catalog = {
    common: {
        back: 'Volver',
        cancel: 'Cancelar',
    },
    format: {
        weekdays: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
        weekdaysLong: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
        months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
        date: (weekday, day, month) => `${weekday}, ${day} ${month}`,
        dayMonth: (day, month) => `${day}/${month}`,
        hour: hour => `${hour}h`,
        now: 'ahora',
        inMinutes: n => `En ${n} min`,
        seconds: n => `${n} s`,
        minutes: n => `${n} min`,
        hours: n => `${n} h`,
        hoursMinutes: (hours, minutes) => `${hours} h ${minutes} min`,
        days: n => `${n} d`,
        daysHours: (days, hours) => `${days} d ${hours} h`,
    },
    meters: {
        wasReset: 'Restablecida',
        resetsIn: duration => `Se restablece en ${duration}`,
        resetsOn: (weekday, clock) => `Se restablece el ${weekday}, ${clock}`,
    },
};
