export const en = {
    common: {
        back: 'Back',
        cancel: 'Cancel',
    },
    format: {
        weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        weekdaysLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        date: (weekday: string, day: number, month: string) => `${weekday}, ${month} ${day}`,
        dayMonth: (day: number, month: number) => `${month}/${day}`,
        hour: (hour: string) => `${hour}h`,
        now: 'now',
        inMinutes: (n: number) => `In ${n} min`,
        seconds: (n: number) => `${n} s`,
        minutes: (n: number) => `${n} min`,
        hours: (n: number) => `${n} h`,
        hoursMinutes: (hours: number, minutes: string) => `${hours} h ${minutes} min`,
        days: (n: number) => `${n} d`,
        daysHours: (days: number, hours: number) => `${days} d ${hours} h`,
    },
    meters: {
        wasReset: 'Reset',
        resetsIn: (duration: string) => `Resets in ${duration}`,
        resetsOn: (weekday: string, clock: string) => `Resets ${weekday}, ${clock}`,
    },
};
