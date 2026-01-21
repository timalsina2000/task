import React from 'react';
import { StyleSheet, View } from 'react-native';
import CalendarScreen from '../../screens/calendar';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <CalendarScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});