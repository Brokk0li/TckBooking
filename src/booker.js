
//#region constants
const axios = require('axios');
const { getToTime, getDateNow } = require('./helper.js');
const courtPrefix = "171"
const testing = false;
const successMessage = "Vielen Dank, Ihre Buchung war erfolgreich!"

const bookingType = {
    single30: "1652",
    single60: "1871"
}

const playerLeon = {
    id: "175239",
    name: "Leon Schmidberger"
}

const playerTobias = {
    id: "174766",
    name: "Tobias Kemmler"
}

const courtUse = {
    serve: "291298"
}

module.exports = {
    bookCourtSingle30min,
    bookCourtSingle60min,
    getCredentials
};
//#endregion

//#region booking

/**
 * book court at specified time for 60min with tobias
 * 
*@returns true if booking was successfull otherwise false 
 */
async function bookCourtSingle60min(court, fromTime) {
    const credentials = await getCredentials()
    const duration = 60
    const date = getDateNow()
    const booking = getBooking(court, fromTime, duration, bookingType.single60)
    let currentURL
    try {
        currentURL = await flowInit(date, booking, credentials)
        console.log(currentURL)
        currentURL = await flowBookingType(currentURL, booking, credentials)
        console.log(currentURL)
        currentURL = await flowBooking(currentURL, date, booking, credentials)
        console.log(currentURL)
        currentURL = await flowAddPlayer(currentURL, credentials)
        console.log(currentURL)
        currentURL = await flowConfirm(currentURL, date, booking, credentials)
        console.log(currentURL)
        if (!testing) return await flowCommit(currentURL, credentials)
        else console.log("test executed fully"); return true
    } catch (error) {
        console.log(error.message)
        console.log(error.stack)
        return false
    }
}

/**
 * books court for 30min 
 * 
 * @returns true if the booking was successfull otherwise false
 */
async function bookCourtSingle30min(court, fromTime) {
    const credentials = await getCredentials()
    const duration = 30
    const booking = getBooking(court, fromTime, duration, bookingType.single30)
    const date = getDateNow()
    let currentURL
    try {
        currentURL = await flowInit(date, booking, credentials)
        console.log(currentURL)
        currentURL = await flowBookingType(currentURL, booking, credentials)
        console.log(currentURL)
        currentURL = await flowBooking(currentURL, date, booking, credentials)
        console.log(currentURL)
        currentURL = await flowAddGuest(currentURL, credentials)
        console.log(currentURL)
        currentURL = await flowConfirm(currentURL, date, booking, credentials)
        console.log(currentURL)
        currentURL = await flowAddCourtUsage(currentURL, credentials)
        console.log(currentURL)
        if (!testing) return await flowCommit(currentURL, credentials)
        else console.log("test executed fully"); return true
    } catch (error) {
        console.log(error.message)
        console.log(error.stack)
    }
}

//#endregion

//#region flow functions

/**s0
 * 
 * first request to init flow on ebusy booking portal
 * uses booking variables (court and time) to initiate booking flow
 * return new url location for further booking steps
 * @return s1
 */
async function flowInit(date, booking, credentials) {
    let responseURL
    const URL = "https://tc-kornwestheim.ebusy.de/lite-booking-flow?module=976&court=" +
        courtPrefix + String(booking.court) + "&courts=1711%2C1712%2C1713%2C1714%2C1715%2C1716%2C1717%2C1718%2C1719&date=" +
        date.month + "%2F" + date.day + "%2F" + date.year +
        "&fromTime=" + booking.fromTime.hours + "%3A" + booking.fromTime.minutes +
        "&toTime=" + booking.toTime.hours + "%3A" + booking.toTime.minutes
    await axios.get(URL, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s0")
        })
    if (URL === "https://tc-kornwestheim.ebusy.de/flow-not-found") {
        throw new Error("Flow not found")
    }
    return responseURL
}

/**s1
 * 
 * sets bookingType (30min 1Player, 60min 2Players)
 * @return s2
 */
async function flowBookingType(URL, booking, credentials) {
    let responseURL
    let formDataBookingType = new FormData()
    formDataBookingType.append('purchaseTemplate.bookingType', booking.bookingType)
    formDataBookingType.append('_csrf', credentials.CSRF_TOKEN)

    await axios.post(URL + "&_eventId=next", formDataBookingType, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s1")
        })
    return responseURL
}

/**s2
 * 
 * sets all booking revelant information (date,fromTime,toTime,court,bookingType,playerId)
 * prepares to add additional Player
 * @return s3
 */
async function flowBooking(URL, date, booking, credentials) {
    let responseURL
    let formDataBooking = new FormData()
    formDataBooking.append('_csrf', credentials.CSRF_TOKEN)
    formDataBooking.append('purchaseTemplate.repetition.date', date.day + "." + date.month + "." + date.year)
    formDataBooking.append('purchaseTemplate.repetition.fromTime', booking.fromTime.hours + ":" + booking.fromTime.minutes)
    formDataBooking.append('purchaseTemplate.repetition.toTime', booking.toTime.hours + ":" + booking.toTime.minutes)
    formDataBooking.append('bookingModel.courts[0]', courtPrefix + String(booking.court))
    formDataBooking.append('purchaseTemplate.court', courtPrefix + String(booking.court))
    formDataBooking.append('purchaseTemplate.bookingType', booking.bookingType)
    formDataBooking.append('purchaseTemplate.person', playerLeon.id)
    //third request using new url with player information 
    //e00s2
    await axios.post(URL + "&_eventId=addPlayer&type=additionalPlayer&position=0", formDataBooking, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s2")
        })
    return responseURL
}

/**s3
 * 
 * adds Tobias as additional Player
 * @return s4
 */
async function flowAddPlayer(URL, credentials) {
    let responseURL
    let formDataPlayerTobi = new FormData()
    formDataPlayerTobi.append('_csrf', credentials.CSRF_TOKEN)
    formDataPlayerTobi.append('name', playerTobias.name)

    //fourth request using new url with other player information 
    //e00s3
    await axios.post(URL + "&_eventId=player&player=" + playerTobias.id, formDataPlayerTobi, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s3")
        })
    return responseURL
}

/**s4
 * 
 * sends all previous booking information again to confirm booking
 * @return s5
 */
async function flowConfirm(URL, date, booking, credentials) {
    let responseURL
    let formDataBooking = new FormData()
    formDataBooking.append('_csrf', credentials.CSRF_TOKEN)
    formDataBooking.append('purchaseTemplate.repetition.date', date.day + "." + date.month + "." + date.year)
    formDataBooking.append('purchaseTemplate.repetition.fromTime', booking.fromTime.hours + ":" + booking.fromTime.minutes)
    formDataBooking.append('purchaseTemplate.repetition.toTime', booking.toTime.hours + ":" + booking.toTime.minutes)
    formDataBooking.append('bookingModel.courts[0]', courtPrefix + String(booking.court))
    formDataBooking.append('purchaseTemplate.court', courtPrefix + String(booking.court))
    formDataBooking.append('purchaseTemplate.bookingType', booking.bookingType)
    formDataBooking.append('purchaseTemplate.person', playerLeon.id)
    //fourth request using new commit set other player information
    //e00s4
    await axios.post(URL + "&_eventId=next", formDataBooking, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl

        }).catch(() => {
            throw new Error("Axios Error at step s4")
        })
    if (responseURL.slice(-1) === "4") {
        throw new Error("unable to book 2 hours+ in the future Error")
    }
    return responseURL
}

/**s5
 * 
 * commits the booking to actually book it
 * @return finished booking
 */
async function flowCommit(URL, credentials) {
    let success
    let formDataCommit = new FormData()
    formDataCommit.append('_csrf', credentials.CSRF_TOKEN)

    await axios.post(URL + "&_eventId=commit", formDataCommit, getConfig(credentials))
        .then(response => {
            success = response.data.includes(successMessage)
        }).catch(() => {
            throw new Error("Axios Error at step Commit")
        })
    return success
}

/**s3
 * 
 * @returns s4
 */
async function flowAddGuest(URL, credentials) {
    let responseURL
    let formDataPlayerOther = new FormData()
    formDataPlayerOther.append('_csrf', credentials.CSRF_TOKEN)
    formDataPlayerOther.append('name', "")
    await axios.post(URL + "&_eventId=guest", formDataPlayerOther, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s3")
        })
    return responseURL
}

/**s5
 * 
 * @returns s7
 */
async function flowAddCourtUsage(URL, credentials) {
    let responseURL
    let formDataSingleCourt = new FormData()
    formDataSingleCourt.append('_csrf', credentials.CSRF_TOKEN)
    formDataSingleCourt.append('purchaseTemplate.attributes[4981]', courtUse.serve)

    await axios.post(URL + "&_eventId=refresh", formDataSingleCourt, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s5")
        })

    await axios.post(responseURL + "&_eventId=next", formDataSingleCourt, getConfig(credentials))
        .then(response => {
            responseURL = response.request.res.responseUrl
        }).catch(() => {
            throw new Error("Axios Error at step s6")
        })
    return responseURL
}

//#endregion

//#region helper functions



async function getCredentials() {
    let remember_me_cookie = await getRememberMeToken()
    let remember_me = remember_me_cookie.match(/remember-me=([^;]+)/)[1]
    let expires = new Date(remember_me_cookie.match(/Expires=([^;]+)/)[1])
    let jsessionId
    let csrfToken
    const URL = forgeDummyURL()
    const config = {
        headers: {
            Cookie: "remember-me=" + remember_me
        }
    }
    await axios.get(URL, config)
        .then(response => {
            jsessionId = response.headers['set-cookie'][0].match(/JSESSIONID=([^;]+)/)[1]
            let startIndex = response.data.indexOf('value="') + 7;
            let endIndex = response.data.indexOf('"', startIndex);
            csrfToken = response.data.substring(startIndex, endIndex);
        }).catch((error) => {
            console.log(error)
        })
    return {
        REMEMBER_ME: remember_me,
        EXPIRES: expires,
        JSESSIONID: jsessionId,
        CSRF_TOKEN: csrfToken
    }
}

async function getRememberMeToken() {
    let URL = "https://tc-kornwestheim.ebusy.de/login"
    let csrf
    let jsessionId
    let remember_me

    await axios.get(URL)
        .then(response => {
            jsessionId = response.headers['set-cookie'][0].match(/JSESSIONID=([^;]+)/)[1]
            let startIndex = response.data.indexOf('value="') + 7;
            let endIndex = response.data.indexOf('"', startIndex);
            csrf = response.data.substring(startIndex, endIndex);
        }).catch((error) => {
            console.log(error)
            return
        })
    let config = {
        headers: {
            Cookie: "JSESSIONID=" + jsessionId
        },
        maxRedirects: 0,
        validateStatus: function (status) {
            return true;
        }
    }

    let formData = new FormData()
    formData.append('username', process.env.USERNAME)
    formData.append('password', process.env.PASSWORD)
    formData.append('remember-me', 'on')
    formData.append('_csrf', csrf)

    await axios.post(URL, formData, config)
        .then(response => {
            remember_me = response.headers['set-cookie'][1]
        })

    return remember_me
}

function forgeDummyURL() {
    const singleBookingDuration = 30
    const courtString = "1711"
    const currentDate = new Date()
    const day = String(currentDate.getDate()).padStart(2, '0')
    const month = String(currentDate.getMonth() + 1).padStart(2, '0')
    const year = String(currentDate.getFullYear())
    const fromTime = "06:00"
    const fromTimeHours = fromTime.slice(0, 2)
    const fromTimeMinutes = fromTime.slice(-2)
    const toTime = getToTime(fromTime, singleBookingDuration)
    const toTimeHours = toTime.slice(0, 2)
    const toTimeMinutes = toTime.slice(-2)
    return ("https://tc-kornwestheim.ebusy.de/lite-booking-flow?module=976&court=" + courtString + "&courts=1711%2C1712%2C1713%2C1714%2C1715%2C1716%2C1717%2C1718%2C1719&date=" + month + "%2F" + day + "%2F" + year + "&fromTime=" + fromTimeHours + "%3A" + fromTimeMinutes + "&toTime=" + toTimeHours + "%3A" + toTimeMinutes)
}

function getBooking(court, fromTime, duration, bookingType) {
    const fromTimeHours = fromTime.slice(0, 2)
    const fromTimeMinutes = fromTime.slice(-2)
    const toTime = getToTime(fromTime, duration)
    const toTimeHours = toTime.slice(0, 2)
    const toTimeMinutes = toTime.slice(-2)
    return {
        court: court,
        fromTime: {
            hours: fromTimeHours,
            minutes: fromTimeMinutes
        },
        toTime: {
            hours: toTimeHours,
            minutes: toTimeMinutes
        },
        bookingType: bookingType
    }
}

function getConfig(credentials) {
    return {
        headers: {
            Cookie: "remember-me=" + credentials.REMEMBER_ME + ";JSESSIONID=" + credentials.JSESSIONID,
        }
    }
}

//#endregion