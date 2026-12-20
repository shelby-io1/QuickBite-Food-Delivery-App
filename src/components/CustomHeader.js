import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../theme/colors';
import { useNavigation } from '@react-navigation/native';

const CustomHeader = ({ title, icon, onClose }) => {
  const navigation = useNavigation();
  const close = onClose || (() => navigation.goBack());
  return (
    <View style={styles.container}>
      {icon ? (
        <Ionicons name={icon} size={24} color={colors.primary} style={styles.icon} />
      ) : null}
      <Text style={styles.title}>{title}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.close}><Ionicons name="close" size={23} color={colors.text} /></TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  close: { marginLeft: 'auto', width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});

export default CustomHeader;
