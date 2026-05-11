import { createNativeStackNavigator } from '@react-navigation/native-stack';
import PatientTabs from './PatientTabs';
import LogGlucoseScreen from '../screens/patient/LogGlucoseScreen';
import AddMedicationScreen from '../screens/patient/AddMedicationScreen';
import EmergencySOSScreen from '../screens/EmergencySOSScreen';
import ChatScreen from '../screens/patient/ChatScreen';
import MessagesScreen from '../screens/patient/MessagesScreen';

const Stack = createNativeStackNavigator();

export default function PatientStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PatientTabs" component={PatientTabs} />
      <Stack.Screen
        name="LogGlucose"
        component={LogGlucoseScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="AddMedication"
        component={AddMedicationScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="EmergencySOS"
        component={EmergencySOSScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="Messages" component={MessagesScreen} />
    </Stack.Navigator>
  );
}
