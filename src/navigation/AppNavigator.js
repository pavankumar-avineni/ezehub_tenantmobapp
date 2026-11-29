// C:\ezehub\src\navigation\AppNavigator.js
import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeContext';

// Primary Tab Screens
import DashboardScreen from '../screens/DashboardScreen';
import ResidentsScreen from '../screens/ResidentsScreen';
import RentScreen from '../screens/RentScreen';
import VisitorsScreen from '../screens/VisitorsScreen';
import MoreScreen from '../screens/MoreScreen';

// Custom-Header Stack Screens
import BedMapScreen from '../screens/BedMapScreen';
import DiscountsScreen from '../screens/DiscountsScreen';
import PromotionsScreen from '../screens/PromotionsScreen';
import FoodMenuScreen from '../screens/FoodMenuScreen';
import SettingsScreen from '../screens/SettingsScreen';
import BuildingsScreen from '../screens/BuildingsScreen';

// Legacy Stack Sub-Screens (receive automatic themed top-left back button)
import ComplaintsScreen from '../screens/ComplaintsScreen';
import StaffScreen from '../screens/StaffScreen';
import FinanceScreen from '../screens/FinanceScreen';
import InventoryScreen from '../screens/InventoryScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ResidentDetailScreen from '../screens/ResidentDetailScreen';
import AddResidentScreen from '../screens/AddResidentScreen';
import BuildingFormScreen from '../screens/BuildingFormScreen';
import FloorDetailScreen from '../screens/FloorDetailScreen';
import RoomDetailScreen from '../screens/RoomDetailScreen';
import RentDetailScreen from '../screens/RentDetailScreen';
import PaymentProofsScreen from '../screens/PaymentProofsScreen';
import DocumentsScreen from '../screens/DocumentsScreen';
import MaintenanceScreen from '../screens/MaintenanceScreen';
import LoginOtpsScreen from '../screens/LoginOtpsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="Residents"
        component={ResidentsScreen}
        options={{
          tabBarLabel: 'Residents',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>👥</Text>,
        }}
      />
      <Tab.Screen
        name="Rent"
        component={RentScreen}
        options={{
          tabBarLabel: 'Rent',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>💳</Text>,
        }}
      />
      <Tab.Screen
        name="Visitors"
        component={VisitorsScreen}
        options={{
          tabBarLabel: 'Visitors',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>🪪</Text>,
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{
          tabBarLabel: 'More',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>⚙️</Text>,
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { colors } = useTheme();

  const legacyHeaderOptions = (title) => ({
    headerShown: true,
    title,
    headerStyle: { backgroundColor: colors.surface },
    headerTintColor: colors.textPrimary,
    headerTitleStyle: { fontWeight: '800', fontSize: 17 },
    headerShadowVisible: false,
  });

  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {/* Root Bottom Tabs */}
      <Stack.Screen name="MainTabs" component={MainTabs} />

      {/* Screens with Built-In Custom Top-Left Back Header */}
      <Stack.Screen name="Buildings" component={BuildingsScreen} />
      <Stack.Screen name="BedMap" component={BedMapScreen} />
      <Stack.Screen name="Discounts" component={DiscountsScreen} />
      <Stack.Screen name="Promotions" component={PromotionsScreen} />
      <Stack.Screen name="FoodMenu" component={FoodMenuScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />

      {/* Legacy Screens with Automatic Themed Top-Left Back Button */}
      <Stack.Screen name="Complaints" component={ComplaintsScreen} options={legacyHeaderOptions('Complaints & Tickets')} />
      <Stack.Screen name="Staff" component={StaffScreen} options={legacyHeaderOptions('Staff & Wardens')} />
      <Stack.Screen name="Finance" component={FinanceScreen} options={legacyHeaderOptions('Finance & P&L')} />
      <Stack.Screen name="Inventory" component={InventoryScreen} options={legacyHeaderOptions('Inventory & Assets')} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={legacyHeaderOptions('Notifications')} />
      <Stack.Screen name="ResidentDetail" component={ResidentDetailScreen} options={legacyHeaderOptions('Resident Profile')} />
      <Stack.Screen name="AddResident" component={AddResidentScreen} options={legacyHeaderOptions('Add Resident')} />
      <Stack.Screen name="BuildingForm" component={BuildingFormScreen} options={legacyHeaderOptions('Add Building')} />
      <Stack.Screen name="FloorDetail" component={FloorDetailScreen} options={legacyHeaderOptions('Floor')} />
      <Stack.Screen name="RoomDetail" component={RoomDetailScreen} options={legacyHeaderOptions('Room')} />
      <Stack.Screen name="RentDetail" component={RentDetailScreen} options={legacyHeaderOptions('Rent Ledger')} />
      <Stack.Screen name="PaymentProofs" component={PaymentProofsScreen} options={legacyHeaderOptions('Payment Proofs')} />
      <Stack.Screen name="Documents" component={DocumentsScreen} options={legacyHeaderOptions('KYC & Documents')} />
      <Stack.Screen name="Maintenance" component={MaintenanceScreen} options={legacyHeaderOptions('Maintenance')} />
      <Stack.Screen name="LoginOtps" component={LoginOtpsScreen} options={legacyHeaderOptions('Login OTPs')} />
    </Stack.Navigator>
  );
}

export default AppNavigator;