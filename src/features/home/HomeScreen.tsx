import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';

import { DemoStateControls } from './components/DemoStateControls';
import { HomeQueryExample } from './components/HomeQueryExample';
import { SampleForm } from './components/SampleForm';
import type { DemoScenario } from './types/home';

export function HomeScreen() {
  const { t } = useTranslation();
  const [scenario, setScenario] = useState<DemoScenario>('success');

  return (
    <Screen testID="home-screen">
      <View style={styles.heading}>
        <AppText accessibilityRole="header" variant="title">
          {t('home.title', { defaultValue: 'Home' })}
        </AppText>
        <AppText color="muted">
          {t('home.subtitle', {
            defaultValue: 'A small working example of the template architecture.',
          })}
        </AppText>
      </View>

      <Card>
        <View style={styles.heading}>
          <AppText accessibilityRole="header" variant="heading">
            {t('home.queryTitle', { defaultValue: 'Local query example' })}
          </AppText>
          <AppText color="muted">
            {t('home.queryDescription', {
              defaultValue:
                'Switch states to inspect accessible loading, empty, error, and success UI.',
            })}
          </AppText>
        </View>
        <DemoStateControls onChange={setScenario} value={scenario} />
        <HomeQueryExample
          onShowSuccess={() => {
            setScenario('success');
          }}
          scenario={scenario}
        />
      </Card>

      <Card>
        <SampleForm />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: 4,
  },
});
