import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function RestaurantScreen() {
  const restaurants = [
    {
      name: 'Italian Bistro',
      description: 'Classic pasta & pizza with fine wine',
      image: require('@/assets/images/pasta.jpg'),
    },
    {
      name: 'Smoothie King',
      description: 'Healthy drinks & shakes for energy',
      image: require('@/assets/images/shake.jpg'),
    },
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Restaurants</Text>
      {restaurants.map((rest, index) => (
        <View key={index} style={styles.card}>
          <Image source={rest.image} style={styles.image} />
          <Text style={styles.text}>{rest.name}</Text>
          <Text style={styles.desc}>{rest.description}</Text>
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
  text: { marginTop: 8, fontFamily: 'cursive', fontSize: 18, fontWeight: 'bold' },
  desc: { fontSize: 14, color: '#555', marginTop: 4, fontFamily: 'cursive' },
});
