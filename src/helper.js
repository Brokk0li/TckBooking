module.exports = {
    getDateNow,
    dateToString,
    compareTime,
    getNextTime,
    timeCollidesWithBooking,
    getToTime
};

function getDateNow() {
    const currentDate = new Date()
    return {
        day: String(currentDate.getDate()).padStart(2, '0'),
        month: String(currentDate.getMonth() + 1).padStart(2, '0'),
        year: String(currentDate.getFullYear())
    }
}

function dateToString(date) {
    return (date.month + "/" + date.day + "/" + date.year)
}

/**
 * a später als b return positiv
 * a früher als b return negativ
 * a gleich b return 0
 * @param {*} a 
 * @param {*} b 
 * @returns 
 */
function compareTime(a, b) {
    const timeA = a.split(":");
    const timeB = b.split(":");
    const hourA = parseInt(timeA[0]);
    const minuteA = parseInt(timeA[1]);
    const hourB = parseInt(timeB[0]);
    const minuteB = parseInt(timeB[1]);
    if (hourA !== hourB) {
        return hourA - hourB;
    }
    return minuteA - minuteB;
}

function getNextTime(time) {
    const timeA = time.split(":");
    let hourA = parseInt(timeA[0]);
    let minuteA = parseInt(timeA[1]);
    minuteA += 30
    if (minuteA === 60) {
        minuteA -= 60
        hourA += 1
    }
    return String(hourA).padStart(2, "0") + ":" + String(minuteA).padStart(2, "0")
}

function timeCollidesWithBooking(fromTime, court, bookings) {
    let courtBookings = bookings[court]
    for (let booking of courtBookings) {
        if (compareTime(booking.fromTime, fromTime) === 0 || ((compareTime(booking.toTime, fromTime) > 0) && (compareTime(booking.fromTime, fromTime) < 0))) {
            return true
        }
    }
    return false;
}

function getToTime(fromTime, duration) {
    let [hours, minutes] = fromTime.split(":")
    hours = parseInt(hours, 10)
    minutes = parseInt(minutes, 10)
    minutes += duration
    while (minutes >= 60) {
        minutes -= 60
        hours += 1
    }
    let toTime = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`
    return toTime
}