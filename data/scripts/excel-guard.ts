import fs from 'fs';
import path from 'path';

export const EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
export const BACKUP_DIR = path.join(process.cwd(), 'data/source/_backup');

export const KNOWN_META_COLS = [
    'id', 'course', 'slug', 'uksc_code', 'food_type', 'main_cooking_method', 'pre_cooking_method', 'meal_function', 'main_ingredient', 'heating_state', 'moisture_state', 'storage_principle', 'serving_style', 'meal_role', 'is_published', 'published_date', 'modified_date',
    'total_time', 'difficulty', 'spicy_level', 'storage_days', 'season',
    'is_vegetarian', 'is_vegan', 'is_halal_possible', 'is_gluten_free',
    'image_file', 'image_source', 'image_credit', 'image_license', 'image_source_url', 'rank', 'featured', 'refs'
];

export const KNOWN_LANG_COLS = [
    'id', 'name', 'alt_names', 'description', 'ingredients', 'instructions', 'tips',
    'modified_recipe', 'summary', 'yield_description', 'keywords'
];

export function backupExcel() {
    if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
    const timestamp = new Date().toISOString().replace(/[:\-T]/g, '').slice(0, 14);
    const backupPath = path.join(BACKUP_DIR, 'banchan_' + timestamp + '.xlsx');
    if (fs.existsSync(EXCEL_PATH)) {
        fs.copyFileSync(EXCEL_PATH, backupPath);
        
        // Keep only latest 10
        const files = fs.readdirSync(BACKUP_DIR)
            .filter(f => f.startsWith('banchan_') && f.endsWith('.xlsx'))
            .map(f => ({ name: f, path: path.join(BACKUP_DIR, f), stat: fs.statSync(path.join(BACKUP_DIR, f)) }))
            .sort((a, b) => b.stat.mtime.getTime() - a.stat.mtime.getTime());
            
        if (files.length > 10) {
            for (let i = 10; i < files.length; i++) {
                fs.unlinkSync(files[i].path);
            }
        }
    }
}

export function compareAndValidate(oldMeta: any[], newMeta: any[], oldKo: any[], newKo: any[]) {
    const metaRequired = ['id', 'slug', 'uksc_code', 'food_type', 'is_published'];
    const koRequired = ['id', 'name'];

    const newMetaCols = newMeta.length > 0 ? Object.keys(newMeta[0]) : [];
    const newKoCols = newKo.length > 0 ? Object.keys(newKo[0]) : [];

    const missingMeta = metaRequired.filter(c => !newMetaCols.includes(c));
    if (missingMeta.length > 0) {
        throw new Error('[오류] 필수 _meta 컬럼이 누락되었습니다: ' + missingMeta.join(', '));
    }

    const missingKo = koRequired.filter(c => !newKoCols.includes(c));
    if (missingKo.length > 0) {
        throw new Error('[오류] 필수 ko 컬럼이 누락되었습니다: ' + missingKo.join(', '));
    }

    const unknownMeta = newMetaCols.filter(c => !KNOWN_META_COLS.includes(c));
    if (unknownMeta.length > 0) {
        console.warn('\n⚠ 정의되지 않은 _meta 컬럼 발견: ' + unknownMeta.join(', ') + '\n유지합니다. 의도한 것이 아니면 확인하세요.');
    }

    const unknownKo = newKoCols.filter(c => !KNOWN_LANG_COLS.includes(c));
    if (unknownKo.length > 0) {
        console.warn('\n⚠ 정의되지 않은 ko 컬럼 발견: ' + unknownKo.join(', ') + '\n유지합니다. 의도한 것이 아니면 확인하세요.');
    }

    const oldMetaCols = oldMeta.length > 0 ? Object.keys(oldMeta[0]) : [];
    const oldKoCols = oldKo.length > 0 ? Object.keys(oldKo[0]) : [];

    console.log('\n[변경 전] _meta ' + oldMeta.length + '행 × ' + oldMetaCols.length + '컬럼 / ko ' + oldKo.length + '행 × ' + oldKoCols.length + '컬럼');
    console.log('[변경 후] _meta ' + newMeta.length + '행 × ' + newMetaCols.length + '컬럼 / ko ' + newKo.length + '행 × ' + newKoCols.length + '컬럼');

    const reducedMeta = oldMetaCols.filter(c => !newMetaCols.includes(c));
    if (reducedMeta.length > 0) {
        console.warn('⚠ _meta 컬럼 ' + reducedMeta.length + '개 감소:\n  ' + reducedMeta.join(', '));
    }

    const reducedKo = oldKoCols.filter(c => !newKoCols.includes(c));
    if (reducedKo.length > 0) {
        console.warn('⚠ ko 컬럼 ' + reducedKo.length + '개 감소:\n  ' + reducedKo.join(', '));
    }
}