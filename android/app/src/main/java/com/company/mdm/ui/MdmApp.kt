package com.company.mdm.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.Devices
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.company.mdm.ui.navigation.MdmNavHost
import com.company.mdm.ui.navigation.Route
import com.company.mdm.ui.theme.MdmTheme

@Composable
fun MdmApp() {
    MdmTheme {
        val navController = rememberNavController()
        val backStackEntry by navController.currentBackStackEntryAsState()
        val currentRoute = backStackEntry?.destination?.route

        val showBottomBar = currentRoute in Route.bottomBar.map { it.path }

        Scaffold(
            bottomBar = {
                if (showBottomBar) {
                    NavigationBar {
                        Route.bottomBar.forEach { route ->
                            val selected = backStackEntry?.destination?.hierarchy?.any { it.route == route.path } == true
                            NavigationBarItem(
                                selected = selected,
                                onClick = {
                                    navController.navigate(route.path) {
                                        popUpTo(Route.Home.path) { saveState = true }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                },
                                icon = { Icon(iconFor(route), contentDescription = route.label) },
                                label = { Text(route.label) }
                            )
                        }
                    }
                }
            }
        ) { innerPadding ->
            MdmNavHost(
                navController = navController,
                startDestination = Route.Login.path,
                modifier = Modifier.padding(innerPadding)
            )
        }
    }
}

private fun iconFor(route: Route): ImageVector = when (route) {
    Route.Home -> Icons.Filled.Dashboard
    Route.Devices -> Icons.Filled.Devices
    Route.Keywords -> Icons.Filled.Search
    Route.Logs -> Icons.Filled.Description
    Route.Settings -> Icons.Filled.Settings
    else -> Icons.Filled.Dashboard
}
