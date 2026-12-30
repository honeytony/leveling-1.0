import {Shelf,Book} from './src/screens/Shelf';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import SplashScreen from './src/screens/SplashScreen'; // или AnimatedSplash
import ChapterListScreen from './src/screens/ChapterListScreen';
import ChapterReaderScreen from './src/screens/ChapterReaderScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="Splash"
        screenOptions={{ headerShown: false, cardStyle:{backgroundColor:'#000000'} }}
      >
        <Stack.Screen name="Shelf" component={Shelf} />
        <Stack.Screen name="Book" component={Book} />
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="ChapterList" component={ChapterListScreen} />
        <Stack.Screen name="ChapterReader" component={ChapterReaderScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
