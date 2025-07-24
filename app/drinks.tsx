import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function DrinksScreen() {
  const drinks = [
    { name: 'Mango Smoothie', image: require('@/assets/images/mango-smoothie.jpg') },
    { name: 'Lemonade Splash', image: require('@/assets/images/lemonade-splash.jpg') },
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Drinks</Text>
      {drinks.map((drink, index) => (
        <View key={index} style={styles.card}>
          <Image source={drink.image} style={styles.image} />
          <Text style={styles.text}>{drink.name}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F97316', padding: 10 },
  title: { fontSize: 24, fontWeight: 'bold', fontFamily: 'cursive', marginBottom: 15, color: '#000' },
  card: { backgroundColor: '#FFF', marginBottom: 15, borderRadius: 10, padding: 10, elevation: 3 },
  image: { width: '100%', height: 150, borderRadius: 8 },
  text: { marginTop: 8, fontFamily: 'cursive', fontSize: 16 },
});
