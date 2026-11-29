import { Image, type ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { deleteReportPhotos, submitPostDisasterReport, uploadReportPhoto } from '@/api/reports';
import { AddEvidenceRow, EvidenceRow, type EvidenceOption, SelectedEvidenceCard } from '@/components/report/evidence-options';
import { CloseReportButton } from '@/components/report/close-report-button';
import { DisasterTile } from '@/components/report/disaster-tile';
import {
  emptyEvidenceDetails,
  type EvidenceDetails,
  EvidenceDetailsStep,
} from '@/components/report/evidence-details-step';
import { ReportReview } from '@/components/report/report-review';
import { ReportSuccess } from '@/components/report/report-success';
import { WarningBanner } from '@/components/report/warning-banner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogActions,
  DialogCancel,
  DialogClose,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { BorderWidth, FontFamily, Palette, ReportColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { type Concern, ConcernType, concernLabel, MAX_CONCERNS, toConcern } from '@/lib/reports';

type DisasterType = 'flooding';

const DISASTER_TYPES: {
  value: DisasterType;
  label: string;
  icon: ImageSource;
}[] = [
  {
    value: 'flooding',
    label: 'Flooding',
    icon: require('@/assets/images/reportIcons/waves.svg'),
  },
];

// Selection key for evidence the user typed in themselves. Only used on this screen; it's saved as Other.
const CUSTOM_EVIDENCE_PREFIX = 'custom:';
const MAX_CUSTOM_EVIDENCE_LENGTH = 100;

const isCustomEvidence = (value: string) => value.startsWith(CUSTOM_EVIDENCE_PREFIX);

type SelectedEvidence = { value: string; type: ConcernType; customLabel?: string; title: string };

const EVIDENCE_OPTIONS: Record<DisasterType, EvidenceOption[]> = {
  flooding: [
    {
      value: ConcernType.HighWaterline,
      description: 'Marks on walls or trees showing how high water rose.',
      icon: require('@/assets/images/reportIcons/waves.svg'),
    },
    {
      value: ConcernType.StandingWater,
      description: 'Water pooling in streets, yards, or fields that isn’t draining.',
      icon: require('@/assets/images/reportIcons/cloud-rain.svg'),
    },
    {
      value: ConcernType.ImpassableRoadway,
      description: 'Roads blocked or unsafe to cross because of floodwater, mud, or debris.',
      icon: require('@/assets/images/reportIcons/cone.svg'),
    },
    {
      value: ConcernType.BuildingWaterDamage,
      description: 'Water around or inside a building structure that has left damage behind.',
      icon: require('@/assets/images/reportIcons/building-complex.svg'),
    },
    {
      value: ConcernType.InfrastructureDamage,
      description: 'Roads, bridges, culverts, pipes, wells, or septic systems damaged or collapsed.',
      icon: require('@/assets/images/reportIcons/road.svg'),
    },
    {
      value: ConcernType.CropDamage,
      description: 'Flooded fields, or plants and crops that are damaged or washed out.',
      icon: require('@/assets/images/reportIcons/sprout.svg'),
    },
    {
      value: ConcernType.PowerUtilityDamage,
      description: 'Downed lines, flooded electrical equipment, or damaged utilities.',
      icon: require('@/assets/images/reportIcons/zap-off.svg'),
    },
    {
      value: ConcernType.SubmergedVehicle,
      description: 'Car partially or fully underwater or stranded.',
      icon: require('@/assets/images/reportIcons/car.svg'),
    },
  ],
};

export default function ReportScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [showWarning, setShowWarning] = useState(true);
  const [typeExpanded, setTypeExpanded] = useState(true);
  const [disasterType, setDisasterType] = useState<DisasterType | null>(null);

  const [evidence, setEvidence] = useState<string[]>([]);
  const [evidenceQuery, setEvidenceQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // null while choosing evidence; otherwise the index into `selectedEvidence` being filled in.
  const [detailsIndex, setDetailsIndex] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<string, EvidenceDetails>>({});
  // After the last evidence step, the user reviews everything before submitting.
  const [reviewing, setReviewing] = useState(false);
  // Evidence being changed from the review screen. Edits go to `draft` until saved, so Cancel discards them.
  // `token` is unique per editor instance, so a callback still in flight from a closed editor (e.g. a slow photo
  // location lookup) can't write into a different one, or into the same item reopened later.
  const [editing, setEditing] = useState<{ index: number; draft: EvidenceDetails; token: number } | null>(null);
  const editTokenRef = useRef(0);
  // The review card to open on return from editing.
  const [lastEdited, setLastEdited] = useState<string | null>(null);
  // Bumped on reset so updates still in flight from a deleted report (e.g. a slow location lookup) are ignored.
  const sessionRef = useRef(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const canContinue = disasterType !== null && evidence.length > 0;
  const atEvidenceLimit = evidence.length >= MAX_CONCERNS;
  const showEvidenceOptions = evidence.length === 0 || searchFocused;
  const selectedType = DISASTER_TYPES.find((type) => type.value === disasterType);

  const evidenceOptions = useMemo(() => {
    if (!disasterType) return [];
    const query = evidenceQuery.trim().toLowerCase();
    const options = EVIDENCE_OPTIONS[disasterType].filter((option) => !evidence.includes(option.value));
    if (!query) return options;
    return options.filter(
      (option) => concernLabel(option.value).toLowerCase().includes(query) || option.description.toLowerCase().includes(query),
    );
  }, [disasterType, evidenceQuery, evidence]);

  const selectedEvidence = disasterType
    ? evidence.flatMap((value): SelectedEvidence[] => {
        if (isCustomEvidence(value)) {
          const customLabel = value.slice(CUSTOM_EVIDENCE_PREFIX.length);
          return [{ value, type: ConcernType.Other, customLabel, title: concernLabel(ConcernType.Other, customLabel) }];
        }
        const option = EVIDENCE_OPTIONS[disasterType].find((o) => o.value === value);
        return option ? [{ value, type: option.value, title: concernLabel(option.value) }] : [];
      })
    : [];

  const trimmedQuery = evidenceQuery.trim().slice(0, MAX_CUSTOM_EVIDENCE_LENGTH);
  const queryConcern = toConcern(trimmedQuery);
  const alreadySelected = selectedEvidence.some(
    (e) => e.type === queryConcern.type && e.customLabel?.toLowerCase() === queryConcern.customLabel?.toLowerCase()
  );
  const canAddCustomEvidence = trimmedQuery !== '' && evidenceOptions.length === 0 && !alreadySelected;

  const handleSelectType = (type: DisasterType) => {
    setEvidence([]);
    setEvidenceQuery('');

    const unselecting = type === disasterType;
    setDisasterType(unselecting ? null : type);
    setTypeExpanded(unselecting);
  };

  const toggleEvidence = (value: string) => {
    setEvidence((current) => {
      if (current.includes(value)) return current.filter((v) => v !== value);
      return current.length < MAX_CONCERNS ? [...current, value] : current;
    });
    setEvidenceQuery('');
    searchInputRef.current?.blur();
  };

  const addCustomEvidence = () => {
    const value =
      queryConcern.type === ConcernType.Other ? `${CUSTOM_EVIDENCE_PREFIX}${queryConcern.customLabel}` : queryConcern.type;
    setEvidence((current) =>
      current.includes(value) || current.length >= MAX_CONCERNS ? current : [...current, value],
    );
    setEvidenceQuery('');
    searchInputRef.current?.blur();
  };

  const removeEvidence = (value: string) => {
    setEvidence((current) => current.filter((v) => v !== value));
  };

  const hasProgress = disasterType !== null || evidence.length > 0;

  const handleCancel = () => {
    if (hasProgress) setShowDeleteModal(true);
  };

  const handleClose = () => {
    if (hasProgress) setShowDeleteModal(true);
    else router.navigate('/');
  };

  const handleDeleteReport = () => {
    setShowDeleteModal(false);
    resetReport();
    router.navigate('/');
  };

  const resetReport = () => {
    sessionRef.current += 1;
    setDisasterType(null);
    setTypeExpanded(true);
    setEvidence([]);
    setEvidenceQuery('');
    setDetails({});
    setDetailsIndex(null);
    setReviewing(false);
    setEditing(null);
    setLastEdited(null);
  };

  const handleSubmit = async () => {
    if (!user || !disasterType || submitting) return;
    // Every concern carries its own location and time, so each one needs both before submitting.
    const evidenceDetails = selectedEvidence.flatMap((e) => {
      const d = details[e.value];
      return d?.location && d.observedAt ? [{ evidence: e, details: d, location: d.location, observedAt: d.observedAt }] : [];
    });
    if (evidenceDetails.length === 0 || evidenceDetails.length !== selectedEvidence.length) return;
    // Checked before any photos upload, since the database would reject the report anyway.
    if (evidenceDetails.length > MAX_CONCERNS) {
      const extra = evidenceDetails.length - MAX_CONCERNS;
      Alert.alert(
        'Too much evidence',
        `A report can include up to ${MAX_CONCERNS} pieces of evidence. Remove ${extra} to submit.`,
      );
      return;
    }

    setSubmitting(true);
    const uploadedPaths: string[] = [];
    const uploads = new Map<string, Promise<string>>();
    try {
      const uploadOnce = (uri: string) => {
        let upload = uploads.get(uri);
        if (!upload) {
          upload = uploadReportPhoto(user.uid, uri, (path) => uploadedPaths.push(path)).then(({ url }) => url);
          uploads.set(uri, upload);
        }
        return upload;
      };

      const concerns: Concern[] = await Promise.all(
        evidenceDetails.map(async ({ evidence: e, details: d, location, observedAt }) => {
          const description = d.description.trim();
          return {
            type: e.type,
            ...(e.customLabel && { customLabel: e.customLabel }),
            latitude: location.latitude,
            longitude: location.longitude,
            locationSource: d.locationSource,
            observedAt: observedAt.toISOString(),
            observedAtSource: d.observedAtSource,
            damageRating: d.damageRating,
            ...(description && { description }),
            photoUrls: await Promise.all(
              d.photos.map(async (photo) => ({
                url: await uploadOnce(photo.uri),
                latitude: photo.latitude,
                longitude: photo.longitude,
              })),
            ),
          };
        }),
      );

      await submitPostDisasterReport({
        userId: user.uid,
        disasterType,
        concerns,
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to submit report', err);
      await Promise.allSettled(uploads.values());
      deleteReportPhotos(uploadedPaths);
      Alert.alert('Couldn’t submit report', 'Something went wrong. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessDone = () => {
    setSubmitted(false);
    resetReport();
    router.navigate('/');
  };

  const deleteModal = (
    <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
      <DialogClose />
      <DialogTitle
        icon={
          <SymbolView name={{ ios: 'trash', android: 'delete', web: 'delete' }} size={22} tintColor={Palette.brand.accent.default} />
        }>
        Delete this report?
      </DialogTitle>
      <DialogDescription>
        Your evidence selections and any photos you added will be deleted. This can’t be undone.
      </DialogDescription>
      <DialogActions>
        <DialogCancel>
          <Button label="Cancel" variant="tertiary" labelColor={Palette.text.neutral.deep} />
        </DialogCancel>
        <Button label="Delete report" variant="destructive" onPress={handleDeleteReport} />
      </DialogActions>
    </Dialog>
  );

  if (submitted) return <ReportSuccess onDone={handleSuccessDone} />;

  // Photos added to the report's other evidence, offered as "Previous uploads".
  const previousPhotosFor = (value: string) =>
    selectedEvidence
      .filter((e) => e.value !== value)
      .flatMap((e) => details[e.value]?.photos ?? [])
      .filter((photo, i, all) => all.findIndex((p) => p.uri === photo.uri) === i);

  const editingEvidence = editing ? selectedEvidence[editing.index] : undefined;
  if (editing && editingEvidence) {
    const { token } = editing;
    const saved = details[editingEvidence.value];
    const closeEditor = () => {
      setLastEdited(editingEvidence.value);
      setEditing(null);
    };
    return (
      <EvidenceDetailsStep
        key={`edit-${token}`}
        mode="edit"
        title={editingEvidence.title}
        disasterLabel={selectedType?.label ?? ''}
        step={editing.index + 1}
        totalSteps={selectedEvidence.length}
        details={editing.draft}
        hasChanges={editing.draft !== saved}
        previousPhotos={previousPhotosFor(editingEvidence.value)}
        onChange={(draft) => {
          setEditing((current) => (current?.token === token ? { ...current, draft } : current));
        }}
        onBack={closeEditor}
        onNext={() => {
          setDetails((current) => ({ ...current, [editingEvidence.value]: editing.draft }));
          closeEditor();
        }}
      />
    );
  }

  if (reviewing) {
    return (
      <ReportReview
        disasterLabel={selectedType?.label ?? ''}
        evidence={selectedEvidence.map((e) => ({
          value: e.value,
          title: e.title,
          // Evidence the user typed in has no icon of its own, so it takes the disaster type's.
          icon:
            EVIDENCE_OPTIONS[disasterType ?? 'flooding'].find((o) => o.value === e.value)?.icon ??
            selectedType?.icon ??
            DISASTER_TYPES[0].icon,
          details: details[e.value] ?? emptyEvidenceDetails(),
        }))}
        initiallyExpanded={lastEdited}
        submitting={submitting}
        onEdit={(index) => {
          const value = selectedEvidence[index].value;
          editTokenRef.current += 1;
          setEditing({ index, draft: details[value] ?? emptyEvidenceDetails(), token: editTokenRef.current });
        }}
        onBack={() => {
          setReviewing(false);
          setLastEdited(null);
          setDetailsIndex(selectedEvidence.length - 1);
        }}
        onSubmit={handleSubmit}
      />
    );
  }

  const currentEvidence = detailsIndex !== null ? selectedEvidence[detailsIndex] : undefined;
  if (currentEvidence && detailsIndex !== null) {
    const isLast = detailsIndex === selectedEvidence.length - 1;
    const session = sessionRef.current;
    return (
      <>
        <EvidenceDetailsStep
          key={currentEvidence.value}
          title={currentEvidence.title}
          disasterLabel={selectedType?.label ?? ''}
          step={detailsIndex + 1}
          totalSteps={selectedEvidence.length}
          details={details[currentEvidence.value] ?? emptyEvidenceDetails()}
          previousPhotos={previousPhotosFor(currentEvidence.value)}
          onChange={(next) => {
            if (session !== sessionRef.current) return;
            setDetails((current) => ({
              ...current,
              [currentEvidence.value]: next,
            }));
          }}
          onBack={() => setDetailsIndex(detailsIndex === 0 ? null : detailsIndex - 1)}
          onNext={() => {
            if (isLast) {
              setDetailsIndex(null);
              setReviewing(true);
            } else {
              setDetailsIndex(detailsIndex + 1);
            }
          }}
          onClose={handleClose}
        />
        {deleteModal}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">
              Disaster Evidence Report
            </Text>
            <CloseReportButton onPress={handleClose} />
          </View>
          <Text style={styles.requiredNote}>*Required</Text>
        </View>

        {showWarning && <WarningBanner onDismiss={() => setShowWarning(false)} />}

        {selectedType && !typeExpanded ? (
          <Pressable
            style={[styles.card, styles.summaryCard]}
            onPress={() => setTypeExpanded(true)}
            accessibilityRole="button"
            accessibilityLabel={`Disaster type, ${selectedType.label}. Tap to change.`}
            accessibilityState={{ expanded: false }}>
            <Image source={selectedType.icon} style={styles.icon} contentFit="contain" tintColor={ReportColors.title} />
            <View style={styles.summaryText}>
              <Text style={styles.summaryLabel}>
                Disaster type<Text style={styles.requiredMark}>*</Text>
              </Text>
              <Text style={styles.summaryValue}>{selectedType.label}</Text>
            </View>
            <SymbolView
              name={{
                ios: 'chevron.down',
                android: 'keyboard_arrow_down',
                web: 'keyboard_arrow_down',
              }}
              size={18}
              tintColor={ReportColors.chevron}
            />
          </Pressable>
        ) : (
          <View style={styles.card}>
            <Pressable
              style={styles.cardHeader}
              onPress={() => setTypeExpanded((v) => !v)}
              accessibilityRole="button"
              accessibilityState={{ expanded: typeExpanded }}>
              <Text style={styles.question}>
                What type of <Text style={styles.questionEmphasis}>disaster</Text> are you reporting?
                <Text style={styles.requiredMark}>*</Text>
              </Text>
              <SymbolView
                name={{
                  ios: 'chevron.up',
                  android: 'keyboard_arrow_up',
                  web: 'keyboard_arrow_up',
                }}
                size={18}
                tintColor={ReportColors.chevron}
                style={!typeExpanded && styles.chevronCollapsed}
              />
            </Pressable>

            {typeExpanded && (
              <View style={styles.tiles}>
                {DISASTER_TYPES.map((type) => (
                  <DisasterTile
                    key={type.value}
                    label={type.label}
                    icon={type.icon}
                    selected={disasterType === type.value}
                    onPress={() => handleSelectType(type.value)}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {disasterType && (
          <View style={styles.evidenceSection}>
            <Text style={styles.sectionTitle}>Your evidence</Text>

            {selectedEvidence.length > 0 && (
              <View style={styles.selectedEvidenceList}>
                {selectedEvidence.map((option) => (
                  <SelectedEvidenceCard
                    key={option.value}
                    title={option.title}
                    onRemove={() => removeEvidence(option.value)}
                  />
                ))}
              </View>
            )}

            <View style={styles.evidenceIntro}>
              <Text style={styles.question}>
                What <Text style={styles.questionEmphasis}>evidence of damage</Text> do you see?
                <Text style={styles.requiredMark}>*</Text>
              </Text>
              <Text style={styles.helperText}>Select all that apply. You’ll add photos and details for each one.</Text>
            </View>

            <View style={styles.search}>
              <SymbolView
                name={{
                  ios: 'magnifyingglass',
                  android: 'search',
                  web: 'search',
                }}
                size={18}
                tintColor={ReportColors.text}
              />
              <TextInput
                ref={searchInputRef}
                style={styles.searchInput}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                maxLength={MAX_CUSTOM_EVIDENCE_LENGTH}
                value={evidenceQuery}
                onChangeText={setEvidenceQuery}
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel="Search evidence of damage"
              />
            </View>

            {showEvidenceOptions && atEvidenceLimit && (
              <Text style={styles.emptyText}>
                You can add up to {MAX_CONCERNS} pieces of evidence. Remove one to add another.
              </Text>
            )}
            {showEvidenceOptions && !atEvidenceLimit && (
              <View>
                {evidenceOptions.map((option, index) => (
                  <EvidenceRow
                    key={option.value}
                    option={option}
                    selected={evidence.includes(option.value)}
                    showDivider={index < evidenceOptions.length - 1}
                    onPress={() => toggleEvidence(option.value)}
                  />
                ))}
                {canAddCustomEvidence && <AddEvidenceRow title={trimmedQuery} onPress={addCustomEvidence} />}
                {alreadySelected && evidenceOptions.length === 0 && (
                  <Text style={styles.emptyText}>“{trimmedQuery}” is already in your evidence.</Text>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <View style={styles.actions}>
        <Pressable style={[styles.button, styles.cancelButton]} onPress={handleCancel} accessibilityRole="button">
          <Text style={[styles.buttonText, styles.cancelText]}>Cancel</Text>
        </Pressable>
        <Pressable
          style={[styles.button, canContinue ? styles.nextButton : styles.nextButtonDisabled]}
          onPress={() => setDetailsIndex(0)}
          disabled={!canContinue}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canContinue }}>
          <Text style={[styles.buttonText, canContinue ? styles.nextText : styles.nextTextDisabled]}>Next</Text>
        </Pressable>
      </View>

      {deleteModal}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ReportColors.background },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
    gap: Spacing.four,
  },
  header: { gap: Spacing.two },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  title: {
    fontFamily: FontFamily.regular,
    fontSize: 24,
    color: ReportColors.title,
  },
  requiredNote: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: ReportColors.required,
  },
  card: {
    padding: Spacing.eleven,
    gap: Spacing.eleven,
    borderWidth: BorderWidth.default,
    borderRadius: 8,
    borderColor: ReportColors.cardBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  question: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 16.8,
    color: ReportColors.text,
  },
  questionEmphasis: { fontFamily: FontFamily.bold },
  requiredMark: { color: ReportColors.required },
  icon: { width: 36, height: 36 },
  chevronCollapsed: { transform: [{ rotate: '180deg' }] },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.seven },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  summaryText: { flex: 1, gap: Spacing.one },
  summaryLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: ReportColors.text,
  },
  summaryValue: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: ReportColors.tileText,
  },
  evidenceSection: { gap: Spacing.three },
  sectionTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: ReportColors.title,
  },
  selectedEvidenceList: { gap: Spacing.two, marginBottom: Spacing.three },
  evidenceIntro: { gap: Spacing.two },
  helperText: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: ReportColors.text,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.seven,
    height: 44,
    borderWidth: BorderWidth.default,
    borderRadius: 8,
    borderColor: ReportColors.tileBorder,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: ReportColors.text,
  },
  emptyText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: ReportColors.tileText,
    paddingVertical: Spacing.three,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.seven,
    borderRadius: 8,
  },
  cancelButton: { flex: 0.7 },
  nextButton: { backgroundColor: ReportColors.primary },
  nextButtonDisabled: { backgroundColor: ReportColors.disabled },
  buttonText: { fontFamily: FontFamily.regular, fontSize: 16, lineHeight: 22 },
  cancelText: { color: ReportColors.cancelText },
  nextText: { color: ReportColors.onPrimary },
  nextTextDisabled: { color: ReportColors.onDisabled },
});
