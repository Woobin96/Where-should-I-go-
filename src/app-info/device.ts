import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import config from '../../app.json';
import type { BuildInfo, Diagnostics } from './model';

const kind = Platform.OS === 'web' ? 'web' : Constants.executionEnvironment === ExecutionEnvironment.StoreClient ? 'preview' : 'installed';
export const installation: BuildInfo = {
  kind,
  version:kind === 'installed' ? Application.nativeApplicationVersion : (Constants.expoConfig?.version ?? config.expo.version),
  build:kind === 'installed' ? Application.nativeBuildVersion : null,
};
export function diagnostics(): Diagnostics {
  return {
    version:(installation.version ?? '확인 불가') + (kind === 'preview' ? ' (Expo Go 미리보기)' : kind === 'web' ? ' (웹)' : ''),
    build:installation.build ?? (kind === 'installed' ? '확인 불가' : '해당 없음'),
    os: [Device.osName ?? Platform.OS, Device.osVersion].filter(Boolean).join(' '),
    model:Platform.OS === 'web' ? '확인 불가' : Device.modelName ?? '확인 불가',
  };
}
