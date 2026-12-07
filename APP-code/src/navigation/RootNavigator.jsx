import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '@/context/AuthContext';
import { ROLES } from '@/constants/roles';
import { colors } from '@/theme/colors';

import { LoginScreen } from '@/screens/auth/LoginScreen';
import { RegisterCustomerScreen, RegisterVendorScreen } from '@/screens/auth/RegisterScreens';
import { HomeScreen } from '@/screens/shop/HomeScreen';
import { CatalogScreen } from '@/screens/shop/CatalogScreen';
import { ProductDetailScreen } from '@/screens/shop/ProductDetailScreen';
import {
  CartScreen,
  CheckoutScreen,
  OrderConfirmationScreen,
} from '@/screens/shop/CartCheckoutScreens';
import {
  CustomerHomeScreen,
  CustomerOrderDetailScreen,
  CustomerOrdersScreen,
  CustomerReturnsScreen,
  NotificationsScreen,
} from '@/screens/customer/CustomerScreens';
import {
  VendorHomeScreen,
  VendorOrdersScreen,
  VendorProductsScreen,
  VendorReturnsScreen,
  VendorSuborderDetailScreen,
  VendorWithdrawalsScreen,
} from '@/screens/vendor/VendorScreens';
import {
  AdminDisputesScreen,
  AdminHomeScreen,
  AdminOrdersScreen,
  AdminReturnsScreen,
  AdminVendorsScreen,
  AdminWithdrawalsScreen,
} from '@/screens/admin/AdminScreens';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const tabOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.muted,
};

function GuestTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Shop" component={HomeScreen} />
      <Tabs.Screen name="Catalog" component={CatalogScreen} />
      <Tabs.Screen name="CartTab" component={CartScreen} options={{ title: 'Cart' }} />
      <Tabs.Screen name="Account" component={LoginScreen} options={{ title: 'Sign in' }} />
    </Tabs.Navigator>
  );
}

function CustomerTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Shop" component={HomeScreen} />
      <Tabs.Screen name="Catalog" component={CatalogScreen} />
      <Tabs.Screen name="Orders" component={CustomerOrdersScreen} />
      <Tabs.Screen name="Returns" component={CustomerReturnsScreen} />
      <Tabs.Screen name="Account" component={CustomerHomeScreen} />
    </Tabs.Navigator>
  );
}

function VendorTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Home" component={VendorHomeScreen} />
      <Tabs.Screen name="Orders" component={VendorOrdersScreen} />
      <Tabs.Screen name="Products" component={VendorProductsScreen} />
      <Tabs.Screen name="Withdrawals" component={VendorWithdrawalsScreen} />
      <Tabs.Screen name="Returns" component={VendorReturnsScreen} />
    </Tabs.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Home" component={AdminHomeScreen} />
      <Tabs.Screen name="Orders" component={AdminOrdersScreen} />
      <Tabs.Screen name="Vendors" component={AdminVendorsScreen} />
      <Tabs.Screen name="Withdrawals" component={AdminWithdrawalsScreen} />
      <Tabs.Screen name="Returns" component={AdminReturnsScreen} />
    </Tabs.Navigator>
  );
}

function SuperAdminTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Home" component={AdminHomeScreen} />
      <Tabs.Screen name="Orders" component={AdminOrdersScreen} />
      <Tabs.Screen name="Vendors" component={AdminVendorsScreen} />
      <Tabs.Screen name="Withdrawals" component={AdminWithdrawalsScreen} />
      <Tabs.Screen name="Disputes" component={AdminDisputesScreen} />
    </Tabs.Navigator>
  );
}

function roleRoot(role) {
  if (role === ROLES.VENDOR) return 'VendorTabs';
  if (role === ROLES.ADMIN) return 'AdminTabs';
  if (role === ROLES.SUPER_ADMIN) return 'SuperAdminTabs';
  if (role === ROLES.CUSTOMER) return 'CustomerTabs';
  return 'GuestTabs';
}

const sharedScreens = (
  <>
    <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: 'Product' }} />
    <Stack.Screen name="Cart" component={CartScreen} />
    <Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen
      name="OrderConfirmation"
      component={OrderConfirmationScreen}
      options={{ title: 'Confirmed' }}
    />
    <Stack.Screen name="OrderDetail" component={CustomerOrderDetailScreen} options={{ title: 'Order' }} />
    <Stack.Screen name="SuborderDetail" component={VendorSuborderDetailScreen} options={{ title: 'Shipment' }} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="RegisterCustomer" component={RegisterCustomerScreen} options={{ title: 'Customer signup' }} />
    <Stack.Screen name="RegisterVendor" component={RegisterVendorScreen} options={{ title: 'Vendor apply' }} />
    <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Disputes" component={AdminDisputesScreen} />
  </>
);

export const RootNavigator = () => {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const root = user ? roleRoot(user.role) : 'GuestTabs';

  return (
    <NavigationContainer key={user ? `${user.role}-${user.id}` : 'guest'}>
      <Stack.Navigator
        initialRouteName={root}
        screenOptions={{ headerShown: true, headerTintColor: colors.primary }}
      >
        <Stack.Screen name="GuestTabs" component={GuestTabs} options={{ headerShown: false }} />
        <Stack.Screen name="CustomerTabs" component={CustomerTabs} options={{ headerShown: false }} />
        <Stack.Screen name="VendorTabs" component={VendorTabs} options={{ headerShown: false }} />
        <Stack.Screen name="AdminTabs" component={AdminTabs} options={{ headerShown: false }} />
        <Stack.Screen name="SuperAdminTabs" component={SuperAdminTabs} options={{ headerShown: false }} />
        {sharedScreens}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
