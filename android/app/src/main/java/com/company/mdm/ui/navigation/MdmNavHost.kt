package com.company.mdm.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.company.mdm.ui.devices.DevicesScreen
import com.company.mdm.ui.home.HomeScreen
import com.company.mdm.ui.keywords.KeywordsScreen
import com.company.mdm.ui.login.LoginScreen
import com.company.mdm.ui.logs.LogsScreen
import com.company.mdm.ui.profile.ProfileScreen
import com.company.mdm.ui.settings.SettingsScreen

@Composable
fun MdmNavHost(
    navController: NavHostController,
    startDestination: String,
    modifier: Modifier = Modifier
) {
    NavHost(navController = navController, startDestination = startDestination, modifier = modifier) {
        composable(Route.Login.path) {
            LoginScreen(
                onLoggedIn = {
                    navController.navigate(Route.Home.path) {
                        popUpTo(Route.Login.path) { inclusive = true }
                    }
                }
            )
        }
        composable(Route.Home.path) {
            HomeScreen(onOpenProfile = { navController.navigate(Route.Profile.path) })
        }
        composable(Route.Devices.path) { DevicesScreen() }
        composable(Route.Keywords.path) { KeywordsScreen() }
        composable(Route.Logs.path) { LogsScreen() }
        composable(Route.Settings.path) {
            SettingsScreen(
                onLoggedOut = {
                    navController.navigate(Route.Login.path) {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }
        composable(Route.Profile.path) { ProfileScreen() }
    }
}
