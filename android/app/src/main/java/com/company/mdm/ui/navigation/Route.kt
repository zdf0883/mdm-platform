package com.company.mdm.ui.navigation

sealed class Route(val path: String, val label: String) {
    data object Login : Route("login", "Login")
    data object Home : Route("home", "Home")
    data object Devices : Route("devices", "Device")
    data object Keywords : Route("keywords", "Keywords")
    data object Logs : Route("logs", "Logs")
    data object Settings : Route("settings", "Settings")
    data object Profile : Route("profile", "Profile")

    companion object {
        // Screens shown in the bottom navigation bar.
        val bottomBar = listOf(Home, Devices, Keywords, Logs, Settings)
    }
}
