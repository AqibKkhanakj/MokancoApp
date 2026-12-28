
import { useCallback, useMemo, useState } from 'react';
import {
  Image as PreviewImage,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import {
  ChevronRight,
  Download,
  Eye,
  FileImage,
  FileText,
  Folder,
  Image,
  MoreVertical,
  Video,
} from 'lucide-react-native';

import { AssetImageViewer } from '../../components/AssetImageViewer';
import { useAssetActions } from '../../components/useAssetActions';
import { FilterPopup } from '../../components/FilterPopup';
import { PageHeading } from '../../components/PageHeading';
import { FooterMenu } from '../../components/FooterMenu';
import { Screen } from '../../components/Screen';
import { SearchBar } from '../../components/SearchBar';
import { WorkspaceHeader } from '../../components/WorkspaceHeader';
import { colors } from '../../theme/palette';
import { useAppSelector } from '../../app/hooks';
import { apiErrorMessage } from '../../services/api/errors';
import {
  useGetMarketingAssetsQuery,
  useGetMarketingFolderPathQuery,
  useGetMarketingFoldersQuery,
  type ApiAsset,
} from '../../services/api/assetsApi';

type AssetType = 'Post card' | 'Banners' | 'Logo' | 'Video' | 'Other';

type MarketingAsset = {
  id: string;
  name: string;
  type: AssetType;
  visibility: 'General' | 'Specific To You';
  fileUrl: string;
  fileName: string;
  contentType: string;
};

const visibilityOptions = [
  'All Visibility',
  'General Only',
  'Specific To You',
];

const typeOptions = [
  'All Types',
  'Post card',
  'Banners',
  'Logo',
  'Other',
];

function visibilityLabel(asset: ApiAsset): MarketingAsset['visibility'] {
  return asset.visibility === 'location' ? 'Specific To You' : 'General';
}

function assetType(asset: ApiAsset): AssetType {
  const kind = asset.type.toLowerCase();
  if (kind === 'postcard' || kind === 'post card') {
    return 'Post card';
  }
  if (kind === 'banner' || kind === 'banners') {
    return 'Banners';
  }
  if (kind === 'logo') {
    return 'Logo';
  }
  if (kind === 'video' || asset.contentType.toLowerCase().startsWith('video/')) {
    return 'Video';
  }
  return 'Other';
}

function isImageAsset(asset: MarketingAsset) {
  const file = `${asset.fileName} ${asset.fileUrl}`.toLowerCase();
  return asset.contentType.toLowerCase().startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(file);
}

function assetFromApi(asset: ApiAsset): MarketingAsset {
  return {
    id: asset.id,
    name: asset.name,
    type: assetType(asset),
    visibility: visibilityLabel(asset),
    fileUrl: asset.fileUrl,
    fileName: asset.originalFileName || asset.name,
    contentType: asset.contentType,
  };
}

export function MarketingAssetsScreen() {
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('All Visibility');
  const [assetType, setAssetType] = useState('All Types');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const token = useAppSelector(state => state.auth.token);
  const { viewer, downloadingId, viewAsset, saveAsset, closeViewer } = useAssetActions(token);
  const {
    data: assetsData,
    isLoading: assetsLoading,
    isError: assetsError,
    error: assetsQueryError,
    refetch: refetchAssets,
    isUninitialized: assetsUninitialized,
  } = useGetMarketingAssetsQuery(folderId, {
    skip: !token,
    refetchOnMountOrArgChange: true,
  });
  const {
    data: foldersData,
    isLoading: foldersLoading,
    isError: foldersError,
    error: foldersQueryError,
    refetch: refetchFolders,
    isUninitialized: foldersUninitialized,
  } = useGetMarketingFoldersQuery(folderId, {
    skip: !token,
    refetchOnMountOrArgChange: true,
  });
  const { data: pathData, refetch: refetchPath, isUninitialized: pathUninitialized } =
    useGetMarketingFolderPathQuery(folderId ?? '', {
      skip: !token || !folderId,
    });

  useFocusEffect(
    useCallback(() => {
      if (!token) {
        return;
      }
      if (!assetsUninitialized) {
        refetchAssets();
      }
      if (!foldersUninitialized) {
        refetchFolders();
      }
      if (folderId && !pathUninitialized) {
        refetchPath();
      }
    }, [
      token,
      folderId,
      assetsUninitialized,
      foldersUninitialized,
      pathUninitialized,
      refetchAssets,
      refetchFolders,
      refetchPath,
    ]),
  );

  const assets = useMemo(
    () => (assetsData?.assets ?? []).map(assetFromApi).filter(asset => asset.type !== 'Video'),
    [assetsData],
  );
  const folders = useMemo(() => foldersData?.folders ?? [], [foldersData]);
  const path = pathData?.folders ?? [];
  const isLoading = assetsLoading || foldersLoading;
  const isError = assetsError || foldersError;
  const error = assetsQueryError ?? foldersQueryError;

  const filteredFolders = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) {
      return folders;
    }
    return folders.filter(folder => folder.name.toLowerCase().includes(needle));
  }, [folders, search]);

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch = asset.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesVisibility =
        visibility === 'All Visibility' ||
        (visibility === 'General Only' &&
          asset.visibility === 'General') ||
        (visibility === 'Specific To You' &&
          asset.visibility === 'Specific To You');

      const matchesType =
        assetType === 'All Types' || asset.type === assetType;

      return matchesSearch && matchesVisibility && matchesType;
    });
  }, [assets, search, visibility, assetType]);

  const getAssetIcon = (type: AssetType) => {
    switch (type) {
      case 'Video':
        return Video;
      case 'Logo':
        return Image;
      case 'Post card':
        return FileImage;
      case 'Banners':
        return Image;
      default:
        return FileText;
    }
  };

  return (
    <Screen>
      <View className="flex-1">
        <WorkspaceHeader />
        <ScrollView
          className="flex-1"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <PageHeading
            title="Marketing Assets"
            subtitle="View and download available marketing assets."
          />

          <View className="mt-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search marketing assets..."
              onFilterPress={() => setFiltersOpen(true)}
            />
            <Text className="mt-3 text-xs text-line">
              {filteredFolders.length} folders · {filteredAssets.length} files
            </Text>
          </View>

          {folderId ? (
            <View style={styles.crumbRow}>
              <Pressable
                onPress={() => {
                  setFolderId(null);
                  setActiveMenu(null);
                }}
              >
                <Text style={styles.crumbLink}>Marketing Assets</Text>
              </Pressable>
              {path.map(folder => (
                <View key={folder.id} style={styles.crumbItem}>
                  <ChevronRight color={colors.line} size={14} />
                  <Pressable
                    onPress={() => {
                      setFolderId(folder.id);
                      setActiveMenu(null);
                    }}
                  >
                    <Text
                      style={folder.id === folderId ? styles.crumbCurrent : styles.crumbLink}
                      numberOfLines={1}
                    >
                      {folder.name}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {!token ? (
            <Text className="mt-6 text-sm text-danger">Sign in again to load marketing assets.</Text>
          ) : isLoading && assets.length === 0 && folders.length === 0 ? (
            <Text className="mt-6 text-sm text-line">Loading marketing assets...</Text>
          ) : isError && assets.length === 0 && folders.length === 0 ? (
            <Text className="mt-6 text-sm text-danger">{apiErrorMessage(error)}</Text>
          ) : null}

          {filteredFolders.length > 0 ? (
            <View className="mt-6 gap-3">
              {filteredFolders.map(folder => (
                <Pressable
                  key={folder.id}
                  style={styles.folderCard}
                  onPress={() => {
                    setFolderId(folder.id);
                    setActiveMenu(null);
                  }}
                >
                  <Folder color={colors.gold} size={22} strokeWidth={1.7} />
                  <Text numberOfLines={1} style={styles.folderName}>
                    {folder.name}
                  </Text>
                  <ChevronRight color={colors.line} size={18} />
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* Marketing Assets */}
          <View className="mb-3 mt-6 flex-row items-center justify-between">
            <Text className="text-base font-semibold text-ink">
              Marketing assets
            </Text>

            <Text className="text-xs text-line">
              {filteredAssets.length} files
            </Text>
          </View>

          <View className="gap-3">
            {filteredAssets.map((asset) => {
              const AssetIcon = getAssetIcon(asset.type);

              return (
                <View
                  key={asset.id}
                  style={styles.assetCard}
                >
                  {/* Asset Header */}
                  <View className="flex-row items-center justify-between px-3 py-3">
                    <View className="flex-1 flex-row items-center gap-2">
                      <AssetIcon
                        color={
                          asset.type === 'Video'
                            ? colors.gold
                            : colors.line
                        }
                        size={19}
                        strokeWidth={1.8}
                      />

                      <Text
                        numberOfLines={1}
                        className="flex-1 text-sm font-semibold text-ink"
                      >
                        {asset.name}
                      </Text>
                    </View>

                    <Pressable
                      hitSlop={10}
                      onPress={() =>
                        setActiveMenu(
                          activeMenu === asset.id ? null : asset.id,
                        )
                      }
                    >
                      <MoreVertical
                        color={colors.line}
                        size={20}
                      />
                    </Pressable>
                  </View>

                  {/* Asset Preview */}
                  <View className="px-3 pb-3">
                    <View style={styles.assetPreview}>
                      <View style={styles.assetCategoryBadge}>
                        <Text style={styles.assetCategoryText}>
                          {asset.visibility}
                        </Text>
                      </View>

                      {asset.fileUrl && isImageAsset(asset) ? (
                        <PreviewImage source={{ uri: asset.fileUrl }} style={styles.previewImage} resizeMode="cover" />
                      ) : (
                      <>
                      <AssetIcon
                        color={
                          asset.type === 'Video'
                            ? colors.gold
                            : '#F87171'
                        }
                        size={48}
                        strokeWidth={1.5}
                      />

                      <Text style={styles.assetTypeLabel}>
                        {asset.type.toUpperCase()}
                      </Text>
                      </>
                      )}
                    </View>

                    <View className="mt-3 flex-row items-center gap-4">
                      {isImageAsset(asset) ? (
                        <Pressable
                          className="flex-row items-center gap-1"
                          onPress={() =>
                            viewAsset({
                              id: asset.id,
                              name: asset.name,
                              fileUrl: asset.fileUrl,
                              fileName: asset.fileName,
                              image: true,
                            })
                          }
                        >
                          <Eye color={colors.ink} size={16} />
                          <Text className="text-xs font-semibold text-ink">
                            View
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        className="flex-row items-center gap-1"
                        disabled={downloadingId === asset.id}
                        onPress={() =>
                          saveAsset({
                            id: asset.id,
                            name: asset.name,
                            fileUrl: asset.fileUrl,
                            fileName: asset.fileName,
                            image: isImageAsset(asset),
                          })
                        }
                      >
                        <Download color={colors.gold} size={16} />
                        <Text className="text-xs font-semibold text-gold">
                          {downloadingId === asset.id ? 'Saving...' : 'Download'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {activeMenu === asset.id && (
                    <View style={styles.moreMenu}>
                      {isImageAsset(asset) ? (
                        <Pressable
                          onPress={() => {
                            setActiveMenu(null);
                            viewAsset({
                              id: asset.id,
                              name: asset.name,
                              fileUrl: asset.fileUrl,
                              fileName: asset.fileName,
                              image: true,
                            });
                          }}
                          className="flex-row items-center gap-2 px-3 py-3"
                        >
                          <Eye color={colors.ink} size={16} />
                          <Text className="text-sm text-ink">
                            View asset
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => {
                          setActiveMenu(null);
                          saveAsset({
                            id: asset.id,
                            name: asset.name,
                            fileUrl: asset.fileUrl,
                            fileName: asset.fileName,
                            image: isImageAsset(asset),
                          });
                        }}
                        className="flex-row items-center gap-2 px-3 py-3"
                      >
                        <Download color={colors.ink} size={16} />
                        <Text className="text-sm text-ink">
                          Download
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Empty State */}
          {token && !isLoading && !isError && filteredAssets.length === 0 && filteredFolders.length === 0 && (
              <View className="mt-5 items-center rounded-2xl bg-surface px-5 py-10">
                <FileText color={colors.line} size={38} />

                <Text className="mt-3 text-base font-semibold text-ink">
                  {folderId ? 'This folder is empty' : 'No marketing assets found'}
                </Text>

                <Text className="mt-1 text-center text-sm text-line">
                  {folderId ? 'Open another folder or go back.' : 'Try changing your search or filters.'}
                </Text>
              </View>
            )}
        </ScrollView>

        {/* Footer Navigation */}
        <FooterMenu current="MarketingAssets" />
        <AssetImageViewer
          visible={Boolean(viewer)}
          name={viewer?.name ?? ''}
          fileUrl={viewer?.fileUrl ?? ''}
          token={token}
          onClose={closeViewer}
        />
        <FilterPopup
          visible={filtersOpen}
          title="Marketing filters"
          onClose={() => setFiltersOpen(false)}
          sections={[
            {
              title: 'Visibility',
              selected: visibility,
              defaultValue: 'All Visibility',
              options: visibilityOptions.map(item => ({ label: item, value: item })),
              onChange: setVisibility,
            },
            {
              title: 'Type',
              selected: assetType,
              defaultValue: 'All Types',
              options: typeOptions.map(item => ({ label: item, value: item })),
              onChange: setAssetType,
            },
          ]}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },

  folderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAE8E2',
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    gap: 10,
  },

  folderName: {
    flex: 1,
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },

  crumbRow: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
  },

  crumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
  },

  crumbLink: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '600',
  },

  crumbCurrent: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },

  assetCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#EAE8E2',
    borderRadius: 17,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'visible',
  },

  assetPreview: {
    height: 155,
    backgroundColor: '#F0F4F8',
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  assetCategoryBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EAE8E2',
  },

  assetCategoryText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#475569',
  },

  previewImage: {
    width: '100%',
    height: '100%',
  },

  assetTypeLabel: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    color: colors.line,
  },

  moreMenu: {
    position: 'absolute',
    top: 45,
    right: 12,
    width: 165,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAE8E2',
    zIndex: 10,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
});
