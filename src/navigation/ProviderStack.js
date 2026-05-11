import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProviderDashboardScreen from '../screens/provider/ProviderDashboardScreen';
import PatientDetailScreen from '../screens/provider/PatientDetailScreen';
import ProviderChatScreen from '../screens/provider/ProviderChatScreen';

const Stack = createNativeStackNavigator();

export default function ProviderStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProviderDashboard" component={ProviderDashboardScreen} />
      <Stack.Screen name="PatientDetail" component={PatientDetailScreen} />
      <Stack.Screen name="ProviderChat" component={ProviderChatScreen} />
    </Stack.Navigator>
  );
}
