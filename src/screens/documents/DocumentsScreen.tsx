
import { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import {
  Download,
  Eye,
  FileImage,
  FileText,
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
import { useGetAssetsQuery, type ApiAsset } from '../../services/api/assetsApi';

type DocumentItem = {
  id: string;
  name: string;
  category: string;
  type: 'image' | 'video' | 'pdf';
  fileUrl: string;
  fileName: string;
};

function visibilityLabel(asset: ApiAsset) {
  if (asset.visibility === 'location') {
    return 'Specific To You';
  }
  if (asset.visibility === 'global' || !asset.visibility) {
    return 'General';
  }
  return asset.visibility;
}

function documentKind(asset: ApiAsset): DocumentItem['type'] {
  const contentType = asset.contentType.toLowerCase();
  const file = `${asset.originalFileName} ${asset.fileUrl} ${asset.name}`.toLowerCase();
  if (contentType.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(file)) {
    return 'image';
  }
  if (contentType.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/.test(file)) {
    return 'video';
  }
  return 'pdf';
}

function documentFromApi(asset: ApiAsset): DocumentItem {
  return {
    id: asset.id,
    name: asset.name,
    category: visibilityLabel(asset),
    type: documentKind(asset),
    fileUrl: asset.fileUrl,
    fileName: asset.originalFileName || asset.name,
  };
}

export function DocumentsScreen() {
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('All Visibility');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const token = useAppSelector(state => state.auth.token);
  const { viewer, downloadingId, viewAsset, saveAsset, closeViewer } = useAssetActions(token);
  const { data, isLoading, isError, error, refetch, isUninitialized } = useGetAssetsQuery('documents', {
    skip: !token,
    refetchOnMountOrArgChange: true,
  });

  useFocusEffect(
    useCallback(() => {
      if (token && !isUninitialized) {
        refetch();
      }
    }, [token, isUninitialized, refetch]),
  );

  const documents = useMemo(
    () => (data?.assets ?? []).map(documentFromApi).filter(document => document.type !== 'video'),
    [data],
  );
  const visibilityOptions = useMemo(() => {
    const labels = [...new Set(documents.map(document => document.category))];
    return ['All Visibility', ...labels];
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((document) => {
      const matchesSearch = document.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesVisibility =
        visibility === 'All Visibility' ||
        document.category === visibility;

      return matchesSearch && matchesVisibility;
    });
  }, [documents, search, visibility]);

  const renderPreview = (document: DocumentItem) => {
    if (document.type === 'image' && document.fileUrl) {
      return <Image source={{ uri: document.fileUrl }} style={styles.previewImage} resizeMode="cover" />;
    }

    if (document.type === 'image') {
      return (
        <View style={styles.imagePreview}>
          <FileImage color={colors.ink} size={42} strokeWidth={1.5} />
          <Text style={styles.previewLabel}>IMAGE</Text>
        </View>
      );
    }

    if (document.type === 'video') {
      return (
        <View style={styles.videoPreview}>
          <Video color={colors.ink} size={42} strokeWidth={1.5} />
          <Text style={styles.previewLabel}>VIDEO</Text>
        </View>
      );
    }

    return (
      <View style={styles.pdfPreview}>
        <FileText color="#F87171" size={48} strokeWidth={1.7} />
        <Text style={styles.pdfLabel}>PDF DOCUMENT</Text>
      </View>
    );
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
          <PageHeading title="Documents" subtitle="View and download available documents." />

          <View className="mt-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search all files..."
              onFilterPress={() => setFiltersOpen(true)}
            />
            <Text className="mt-3 text-xs text-line">
              0 folders · {filteredDocuments.length} files
            </Text>
          </View>

          {/* Document List Heading */}
          <View className="mb-3 mt-6 flex-row items-center justify-between">
            <Text className="text-base font-semibold text-ink">
              Available documents
            </Text>

            <Text className="text-xs text-line">
              {filteredDocuments.length} files
            </Text>
          </View>

          {!token ? (
            <Text className="mt-6 text-sm text-danger">Sign in again to load documents.</Text>
          ) : isLoading && documents.length === 0 ? (
            <Text className="mt-6 text-sm text-line">Loading documents...</Text>
          ) : isError && documents.length === 0 ? (
            <Text className="mt-6 text-sm text-danger">{apiErrorMessage(error)}</Text>
          ) : null}

          {/* Document Cards */}
          <View className="gap-3">
            {filteredDocuments.map((document) => (
              <View
                key={document.id}
                style={styles.documentCard}
              >
                {/* Document Header */}
                <View className="flex-row items-center justify-between px-3 py-3">
                  <View className="flex-1 flex-row items-center gap-2">
                    {document.type === 'pdf' ? (
                      <FileText
                        color="#F87171"
                        size={19}
                        strokeWidth={1.8}
                      />
                    ) : (
                      <FileImage
                        color={colors.line}
                        size={19}
                        strokeWidth={1.8}
                      />
                    )}

                    <Text
                      numberOfLines={1}
                      className="flex-1 text-sm font-semibold text-ink"
                    >
                      {document.name}
                    </Text>
                  </View>

                  <Pressable
                    hitSlop={10}
                    onPress={() =>
                      setActiveMenu(
                        activeMenu === document.id
                          ? null
                          : document.id,
                      )
                    }
                  >
                    <MoreVertical
                      color={colors.line}
                      size={20}
                    />
                  </Pressable>
                </View>

                {/* Document Preview */}
                <View className="px-3 pb-3">
                  <View style={styles.previewContainer}>
                    {renderPreview(document)}

                    <View style={styles.categoryBadge}>
                      <Text style={styles.categoryText}>
                        {document.category}
                      </Text>
                    </View>
                  </View>

                  <View className="mt-3 flex-row items-center gap-4">
                    {document.type === 'image' ? (
                      <Pressable
                        className="flex-row items-center gap-1"
                        onPress={() =>
                          viewAsset({
                            id: document.id,
                            name: document.name,
                            fileUrl: document.fileUrl,
                            fileName: document.fileName,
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
                      disabled={downloadingId === document.id}
                      onPress={() =>
                        saveAsset({
                          id: document.id,
                          name: document.name,
                          fileUrl: document.fileUrl,
                          fileName: document.fileName,
                          image: document.type === 'image',
                        })
                      }
                    >
                      <Download color={colors.gold} size={16} />
                      <Text className="text-xs font-semibold text-gold">
                        {downloadingId === document.id ? 'Saving...' : 'Download'}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {activeMenu === document.id && (
                  <View style={styles.moreMenu}>
                    {document.type === 'image' ? (
                      <Pressable
                        onPress={() => {
                          setActiveMenu(null);
                          viewAsset({
                            id: document.id,
                            name: document.name,
                            fileUrl: document.fileUrl,
                            fileName: document.fileName,
                            image: true,
                          });
                        }}
                        className="flex-row items-center gap-2 px-3 py-3"
                      >
                        <Eye color={colors.ink} size={16} />
                        <Text className="text-sm text-ink">View document</Text>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={() => {
                        setActiveMenu(null);
                        saveAsset({
                          id: document.id,
                          name: document.name,
                          fileUrl: document.fileUrl,
                          fileName: document.fileName,
                          image: document.type === 'image',
                        });
                      }}
                      className="flex-row items-center gap-2 px-3 py-3"
                    >
                      <Download color={colors.ink} size={16} />
                      <Text className="text-sm text-ink">Download</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Empty State */}
          {token && !isLoading && !isError && filteredDocuments.length === 0 && (
            <View className="mt-5 items-center rounded-2xl bg-surface px-5 py-10">
              <FileText color={colors.line} size={38} />

              <Text className="mt-3 text-base font-semibold text-ink">
                No documents found
              </Text>

              <Text className="mt-1 text-center text-sm text-line">
                Try searching with a different file name.
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Footer Navigation */}
        <FooterMenu current="Documents" />
        <AssetImageViewer
          visible={Boolean(viewer)}
          name={viewer?.name ?? ''}
          fileUrl={viewer?.fileUrl ?? ''}
          token={token}
          onClose={closeViewer}
        />
        <FilterPopup
          visible={filtersOpen}
          title="Document filters"
          onClose={() => setFiltersOpen(false)}
          sections={[
            {
              title: 'Visibility',
              selected: visibility,
              defaultValue: 'All Visibility',
              options: visibilityOptions.map(item => ({ label: item, value: item })),
              onChange: setVisibility,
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

  documentCard: {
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

  previewContainer: {
    height: 155,
    backgroundColor: '#F0F4F8',
    borderRadius: 11,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  imagePreview: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8EDF4',
  },

  videoPreview: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8E1D5',
  },

  pdfPreview: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewImage: {
    width: '100%',
    height: '100%',
  },

  previewLabel: {
    marginTop: 7,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    color: colors.line,
  },

  pdfLabel: {
    marginTop: 7,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    color: colors.line,
  },

  categoryBadge: {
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

  categoryText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#475569',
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
