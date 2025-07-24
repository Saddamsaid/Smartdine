import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function DessertsScreen() {
  const desserts = [
    { name: 'Vanilla Ice Cream', image: require('@/assets/images/vanilla.jpg') },
    { name: 'Choco Lava Cake', image: require('@/assets/images/chocolate.jpg') },
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Desserts</Text>
      {desserts.map((item, index) => (
        <View key={index} style={styles.card}>
          <Image source={item.image} style={styles.image} />
          <Text style={styles.text}>{item.name}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
    header: {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: 'bold',
    fontFamily: 'cursive',
    color: '#000',
    marginVertical: 10,
  },
  container: { 
    flex: 1, 
    backgroundColor: '#F97316', 
    padding: 10 },
  title: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    fontFamily: 'cursive', 
    marginBottom: 15, 
    color: '#000' },
  card: { 
    backgroundColor: '#FFF', 
    marginBottom: 15, 
    borderRadius: 10, 
    padding: 10, 
    elevation: 3 },
  image: { 
    width: '100%', 
    height: 150, 
    borderRadius: 8 },
  text: { 
    marginTop: 8, 
    fontFamily: 'cursive', 
    fontSize: 16 },
});
