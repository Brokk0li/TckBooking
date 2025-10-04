
const axios = require('axios');
const { compareTime } = require('./helper.js')

module.exports = {
    getAllAvailableCourts
};

/**
 * 
 * @param {*} date 
 * @returns 
 */
async function getBookings(date) {
    let allBookings = []
    let data
    const config = {
        headers: {
            Accept: "application/json",
        }
    }
    await axios.get("https://tc-kornwestheim.ebusy.de/lite-module/976?timestamp=&currentDate=" + date, config)
        .then(response => data = response.data)
    for (let i = 0; i < data.reservations.length; i++) {
        let thisBookings = {
            fromTime: data.reservations[i].fromTime,
            toTime: data.reservations[i].toTime,
            court: parseInt(String(data.reservations[i].court).slice(-1)),
        }
        allBookings.push(thisBookings)
    }
    return allBookings
}

async function getAllAvailableCourts(date) {
    let allBookings = await getBookings(date)
    let bookingsPerCourt = [[], [], [], [], [], [], [], [], []]
    allBookings.forEach(booking => { bookingsPerCourt[booking.court - 1].push(booking) }) //sort bookings per court
    bookingsPerCourt.forEach(court => { court = court.sort((a, b) => { return compareTime(a.fromTime, b.fromTime) }) }) //sort bookings per time
    return bookingsPerCourt
}




