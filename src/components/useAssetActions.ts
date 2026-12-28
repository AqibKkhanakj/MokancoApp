import { useState } from 'react';
import { Alert } from 'react-native';
import { downloadAsset } from '../services/assets/downloadAsset';

type ViewableAsset = {
  id: string;
  name: string;
  fileUrl: string;
  fileName: string;
  image: boolean;
};

export function useAssetActions(token: string | null) {
  const [viewer, setViewer] = useState<ViewableAsset | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const viewAsset = (asset: ViewableAsset) => {
    if (!asset.image) {
      return;
    }
    setViewer(asset);
  };

  const saveAsset = async (asset: ViewableAsset) => {
    if (downloadingId) {
      return;
    }
    setDownloadingId(asset.id);
    try {
      await downloadAsset(asset.fileUrl, asset.fileName || asset.name, token);
      Alert.alert('Downloaded', `${asset.name} is saved on this device.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not download this file.';
      Alert.alert('Download', message);
    } finally {
      setDownloadingId(null);
    }
  };

  return {
    viewer,
    downloadingId,
    viewAsset,
    saveAsset,
    closeViewer: () => setViewer(null),
  };
}
