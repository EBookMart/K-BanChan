import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';
import { backupExcel, compareAndValidate } from './excel-guard';

const BANCHAN_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const BACKUP_DIR = path.join(process.cwd(), 'data/source/_backup');
const GLOSSARY_PATH = path.join(process.cwd(), 'data/source/glossary.xlsx');

function migrateGlossary() {
    console.log('Migrating glossary...');
    if (fs.existsSync(GLOSSARY_PATH)) {
        const wb = xlsx.readFile(GLOSSARY_PATH);
        const sheetName = wb.SheetNames[0];
        const sheet = xlsx.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' }) as any[];
        
        const philosophies = [
            { ko: '약식동원', en: 'Yaksik-dongwon', ja: '薬食同源', zh: '药食同源', slug: 'yaksik-dongwon' },
            { ko: '육미', en: 'Yukmi', ja: '六味', zh: '六味', slug: 'yukmi' },
            { ko: '오방색', en: 'Obangsaek', ja: '五方色', zh: '五方色', slug: 'obangsaek' },
            { ko: '나눔', en: 'Nanum', ja: '分かち合い', zh: '分享', slug: 'nanum' },
            { ko: '식재료와 테루아', en: 'Ingredients and Terroir', ja: '食材とテロワール', zh: '食材与风土', slug: 'ingredients-terroir' }
        ];

        let added = 0;
        philosophies.forEach(p => {
            // checking key "ko" or just checking all values
            const exists = sheet.some(r => Object.values(r).some(v => String(v).includes(p.ko) || String(v).includes(p.slug)));
            if (!exists) {
                // Determine headers from existing sheet to match them
                // Assuming it has columns like id, ko, en... 
                const newRow: any = {
                    id: `philosophy-${p.slug}`,
                    ko: p.ko,
                    en: p.en,
                    ja: p.ja,
                    zh: p.zh,
                    es: '', ar: '', ru: '', fr: ''
                };
                sheet.push(newRow);
                added++;
            }
        });

        if (added > 0) {
            const newWs = xlsx.utils.json_to_sheet(sheet);
            wb.Sheets[sheetName] = newWs;
            xlsx.writeFile(wb, GLOSSARY_PATH);
            console.log(`Added ${added} philosophies to glossary.`);
        } else {
            console.log('Philosophies already in glossary.');
        }
    } else {
        console.log('Glossary not found:', GLOSSARY_PATH);
    }
}

function migrateBanchan() {
    console.log('Migrating banchan.xlsx...');
    if (!fs.existsSync(BANCHAN_PATH)) {
        console.error('banchan.xlsx not found!');
        process.exit(1);
    }

    if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
    
    // Backup
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 15);
    const backupPath = path.join(BACKUP_DIR, `banchan_${dateStr}.xlsx`);
    backupExcel();
    console.log(`Backed up using excel-guard`);

    const wb = xlsx.readFile(BANCHAN_PATH);
    const oldMeta = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' });
    const oldKo = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' });

    // Update _meta sheet
    if (wb.Sheets['_meta']) {
        const meta = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];
        const newMeta = meta.map(row => {
            // Drop related_philosophy
            delete row.related_philosophy;

            return row;
        });

        // Reorder columns logically for _meta
        const metaOrder = [
            'id', 'slug', 'uksc_code', 'category',
            'is_published', 'published_date', 'modified_date',
            'total_time', 'difficulty', 'spicy_level',
            'storage_days', 'season',
            'is_vegetarian', 'is_vegan', 'is_halal_possible', 'is_gluten_free',
            'image_file', 'image_source', 'image_credit', 'image_license',
            'rank', 'featured'
        ];

        const finalMeta = newMeta.map(row => {
            const ordered: any = {};
            metaOrder.forEach(k => {
                ordered[k] = row[k] !== undefined ? row[k] : '';
            });
            // catch-all 제거: 정의된 28개 컬럼 외의 레거시(더미) 컬럼들은 전부 삭제
            return ordered;
        });

        wb.Sheets['_meta'] = xlsx.utils.json_to_sheet(finalMeta);
    }

    // Update language sheets
    const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
    LANGS.forEach(lang => {
        if (wb.Sheets[lang]) {
            const sheet = xlsx.utils.sheet_to_json(wb.Sheets[lang], { defval: '' }) as any[];
            const newSheet = sheet.map(row => {
                const newRow: any = { ...row };
                
                // summary 유지, modified_recipe 추가 (본문 영역 유지 필요성 반영)
                if (newRow.summary === undefined) {
                    newRow.summary = '';
                }
                if (newRow.modified_recipe === undefined) {
                    newRow.modified_recipe = '';
                }

                // Remove checklist if it exists since we decided to just use tips
                if (newRow.checklist !== undefined) delete newRow.checklist;

                // Replace pipe with newline
                const arrayFields = ['alt_names', 'ingredients', 'instructions', 'tips', 'modified_recipe', 'keywords'];
                arrayFields.forEach(f => {
                    if (newRow[f] && typeof newRow[f] === 'string') {
                        newRow[f] = newRow[f].split('|').join('\n');
                    }
                });

                return newRow;
            });

            const langOrder = [
                'id', 'name', 'alt_names', 'description',
                'ingredients', 'instructions', 'tips',
                'modified_recipe', 'summary',
                'yield_description', 'keywords'
            ];

            const finalSheet = newSheet.map(row => {
                const ordered: any = {};
                langOrder.forEach(k => {
                    ordered[k] = row[k] !== undefined ? row[k] : '';
                });
                return ordered;
            });

            wb.Sheets[lang] = xlsx.utils.json_to_sheet(finalSheet);
        }
    });

    const newMeta = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' });
    const newKo = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' });
    compareAndValidate(oldMeta, newMeta, oldKo, newKo);

    xlsx.writeFile(wb, BANCHAN_PATH);
    console.log('banchan.xlsx migrated successfully.');
}

migrateGlossary();
migrateBanchan();
