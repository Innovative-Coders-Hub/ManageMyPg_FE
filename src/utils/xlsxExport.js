/**
 * Zero-dependency OOXML (.xlsx) workbook generator with CRC-32 + STORE ZIP.
 * Produces genuine Excel 2007+ .xlsx files with:
 * - ManageMyPG brand navy/blue title & metadata banner
 * - Highlighted column headers with Excel AutoFilter & frozen header panes
 * - Auto-fitted column widths based on actual content length
 * - Zebra striping, crisp borders, currency/integer/percent formats & status tints
 * - Dynamic SUBTOTAL(109, ...) Total rows (update automatically when filtered!)
 * - Multi-sheet workbook support
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes) {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function createZipBlob(files) {
  const encoder = new TextEncoder()
  const localParts = []
  const centralParts = []
  let offset = 0

  for (const file of files) {
    const nameBytes = encoder.encode(file.name)
    const dataBytes = typeof file.content === 'string' ? encoder.encode(file.content) : file.content
    const checksum = crc32(dataBytes)
    const size = dataBytes.length

    const localHeader = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(localHeader.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0x0800, true)
    lv.setUint16(8, 0, true)
    lv.setUint16(10, 0, true)
    lv.setUint16(12, 0x5421, true)
    lv.setUint32(14, checksum, true)
    lv.setUint32(18, size, true)
    lv.setUint32(22, size, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    localHeader.set(nameBytes, 30)
    localParts.push(localHeader, dataBytes)

    const centralHeader = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(centralHeader.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0x0800, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0x5421, true)
    cv.setUint32(16, checksum, true)
    cv.setUint32(20, size, true)
    cv.setUint32(24, size, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    centralHeader.set(nameBytes, 46)
    centralParts.push(centralHeader)

    offset += localHeader.length + dataBytes.length
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0)
  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, files.length, true)
  ev.setUint16(10, files.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)
  ev.setUint16(20, 0, true)

  return new Blob([...localParts, ...centralParts, eocd], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function colLetter(index) {
  let n = index + 1
  let s = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    s = String.fromCharCode(65 + rem) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function sanitizeSheetName(name, usedNames) {
  let base = String(name || 'Report')
    .replace(/[\\/?*[\]:]/g, ' ')
    .trim()
  if (!base) base = 'Report'
  base = base.slice(0, 31)
  if (!usedNames) return base
  let candidate = base
  let counter = 2
  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = ` ${counter++}`
    candidate = base.slice(0, 31 - suffix.length) + suffix
  }
  usedNames.add(candidate.toLowerCase())
  return candidate
}

function buildInlineStringCell(ref, value, styleId) {
  const text = String(value ?? '')
  const preserve = /^\s|\s$/.test(text) ? ' xml:space="preserve"' : ''
  return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t${preserve}>${escapeXml(text)}</t></is></c>`
}

function buildNumberCell(ref, value, styleId) {
  const num = Number(value)
  const safeNum = Number.isFinite(num) ? num : 0
  return `<c r="${ref}" s="${styleId}"><v>${safeNum}</v></c>`
}

function buildFormulaCell(ref, formula, cachedValue, styleId) {
  const num = Number(cachedValue)
  const safeNum = Number.isFinite(num) ? Number(num.toFixed(2)) : 0
  return `<c r="${ref}" s="${styleId}"><f>${escapeXml(formula)}</f><v>${safeNum}</v></c>`
}

// Style indices:
// 0  default
// 1  banner title (navy bg, white bold 14pt, left)
// 2  meta bar (brand blue bg, white bold 9.5pt, left)
// 3  header left    | 4  header right   | 5  header center
// 6  bold text even | 7  bold text odd
// 8  text even      | 9  text odd
// 10 currency even  | 11 currency odd
// 12 center even    | 13 center odd
// 14 status emerald | 15 status blue    | 16 status amber | 17 status rose
// 18 total label    | 19 total currency navy | 20 total currency emerald | 21 total currency amber | 22 total blank
// 23 total integer navy | 24 integer even | 25 integer odd
// 26 percent even   | 27 percent odd    | 28 highlight label | 29 highlight currency | 30 highlight integer | 31 highlight text
// 32 total currency rose | 33 percent 1-decimal header/unused? reserved for future
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3">
    <numFmt numFmtId="164" formatCode="&quot;&#8377;&quot;#,##0.00"/>
    <numFmt numFmtId="165" formatCode="#,##0"/>
    <numFmt numFmtId="166" formatCode="0&quot;%&quot;"/>
  </numFmts>
  <fonts count="14">
    <font><sz val="10"/><color rgb="FF172033"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10"/><color rgb="FF172033"/><name val="Calibri"/><family val="2"/></font>
    <font><sz val="10"/><color rgb="FF334155"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF047857"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF1D4ED8"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FFB45309"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FFBE123C"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF132544"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF047857"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10.5"/><color rgb="FFB45309"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10.5"/><color rgb="FFBE123C"/><name val="Calibri"/><family val="2"/></font>
  </fonts>
  <fills count="11">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF132544"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1D7AF2"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF1F2"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEAF3FF"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE2E8F0"/></left>
      <right style="thin"><color rgb="FFE2E8F0"/></right>
      <top style="thin"><color rgb="FFE2E8F0"/></top>
      <bottom style="thin"><color rgb="FFE2E8F0"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FF334155"/></left>
      <right style="thin"><color rgb="FF334155"/></right>
      <top style="thin"><color rgb="FF132544"/></top>
      <bottom style="medium"><color rgb="FF1D7AF2"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FF1D7AF2"/></top>
      <bottom style="double"><color rgb="FF132544"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="33">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="7" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="8" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="9" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="10" fillId="10" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="10" fillId="10" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="11" fillId="10" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="12" fillId="10" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="10" fillId="10" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="165" fontId="10" fillId="10" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="165" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="165" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="166" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="166" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="10" fillId="10" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="10" fillId="10" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="165" fontId="10" fillId="10" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="10" fillId="10" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="13" fillId="10" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`

const STATUS_STYLE_MAP = {
  PAID: 14,
  ACTIVE: 14,
  COMPLETED: 14,
  APPROVED: 14,
  CONFIRMED: 14,
  BOOKED: 14,
  PARTIALLY_PAID: 15,
  'PARTIALLY PAID': 15,
  PARTIAL: 15,
  PENDING: 16,
  PENDING_PAYMENT: 16,
  'PENDING PAYMENT': 16,
  PENDING_APPROVAL: 16,
  'PENDING APPROVAL': 16,
  DUE: 16,
  UNPAID: 16,
  OVERDUE: 17,
  EXPIRED: 17,
  CANCELLED: 17,
  REFUNDED: 17,
  FAILED: 17,
}

function formatCurrencyMeasure(num) {
  const safe = Number.isFinite(Number(num)) ? Number(num) : 0
  return `₹${safe.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatIntegerMeasure(num) {
  const safe = Number.isFinite(Number(num)) ? Math.round(Number(num)) : 0
  return safe.toLocaleString('en-IN')
}

function buildWorksheetXml({
  title = 'ManageMyPG Report',
  subtitle = '',
  columns = [],
  rows = [],
  showTotals = undefined,
  totalLabel = null,
  autoFilter = true,
  freezeHeader = true,
}) {
  const colCount = Math.max(1, columns.length)
  const lastCol = colLetter(colCount - 1)
  const headerRowNum = 4
  const firstDataRowNum = 5
  const lastDataRowNum = firstDataRowNum + rows.length - 1
  const totalRowNum = lastDataRowNum + 1

  const hasSumCols = columns.some((c) => c.sumTotal)
  const shouldRenderTotals = (showTotals ?? hasSumCols) && hasSumCols && rows.length > 0

  // Auto-calculate column widths from actual max data length (plus room for filter icon & indent)
  const maxLens = columns.map((c) => {
    const labelLen = String(c.label || '').length + (autoFilter ? 5 : 4)
    return Math.max(c.minWidth || 12, labelLen)
  })

  const measureValue = (col, row) => {
    const raw = row[col.key]
    const valueType = (row._cellTypes && row._cellTypes[col.key]) || col.type || 'text'
    if (valueType === 'currency') return formatCurrencyMeasure(raw)
    if (valueType === 'integer') return formatIntegerMeasure(raw)
    if (valueType === 'percent') return `${Math.round(Number(raw) || 0)}%`
    return String(raw ?? '')
  }

  const bump = (idx, text) => {
    const len = String(text ?? '').length + 4
    if (len > maxLens[idx]) maxLens[idx] = len
  }

  const colTotals = columns.map((col) => {
    if (!col.sumTotal) return 0
    return rows.reduce((sum, r) => sum + (Number(r[col.key]) || 0), 0)
  })

  rows.forEach((r) => {
    columns.forEach((col, i) => bump(i, measureValue(col, r)))
  })

  if (shouldRenderTotals) {
    columns.forEach((col, i) => {
      if (!col.sumTotal) return
      bump(i, col.type === 'integer' ? formatIntegerMeasure(colTotals[i]) : formatCurrencyMeasure(colTotals[i]))
    })
  }

  const colsXml = columns
    .map((c, i) => {
      const width = Math.min(c.maxWidth || 44, Math.max(c.minWidth || 12, maxLens[i]))
      return `<col min="${i + 1}" max="${i + 1}" width="${width.toFixed(1)}" customWidth="1"/>`
    })
    .join('')

  const rowXmls = []

  // Row 1: Brand Navy Title Banner
  rowXmls.push(
    `<row r="1" ht="28" customHeight="1">${buildInlineStringCell('A1', title, 1)}${columns
      .slice(1)
      .map((_, i) => `<c r="${colLetter(i + 1)}1" s="1"/>`)
      .join('')}</row>`
  )

  // Row 2: Brand Blue Metadata Subtitle Bar
  rowXmls.push(
    `<row r="2" ht="20" customHeight="1">${buildInlineStringCell('A2', subtitle, 2)}${columns
      .slice(1)
      .map((_, i) => `<c r="${colLetter(i + 1)}2" s="2"/>`)
      .join('')}</row>`
  )

  // Row 3: Spacer
  rowXmls.push('<row r="3" ht="8" customHeight="1"/>')

  // Row 4: Styled Column Header Row
  const headerCells = columns
    .map((col, i) => {
      const defaultAlign =
        col.type === 'currency' || col.type === 'integer' || col.type === 'percent'
          ? 'right'
          : col.type === 'status' || col.type === 'center'
            ? 'center'
            : 'left'
      const align = col.align || defaultAlign
      const styleId = align === 'right' ? 4 : align === 'center' ? 5 : 3
      return buildInlineStringCell(`${colLetter(i)}${headerRowNum}`, col.label, styleId)
    })
    .join('')
  rowXmls.push(`<row r="${headerRowNum}" ht="24" customHeight="1">${headerCells}</row>`)

  // Data Rows
  rows.forEach((row, idx) => {
    const rowNum = firstDataRowNum + idx
    const isOdd = idx % 2 === 1
    const isHighlight = Boolean(row._highlight)

    const cells = columns
      .map((col, ci) => {
        const ref = `${colLetter(ci)}${rowNum}`
        const val = row[col.key]
        const type = (row._cellTypes && row._cellTypes[col.key]) || col.type || 'text'

        if (type === 'currency') {
          const styleId = isHighlight ? 29 : isOdd ? 11 : 10
          return buildNumberCell(ref, val, styleId)
        }
        if (type === 'integer') {
          const styleId = isHighlight ? 30 : isOdd ? 25 : 24
          return buildNumberCell(ref, val, styleId)
        }
        if (type === 'percent') {
          const styleId = isHighlight ? 30 : isOdd ? 27 : 26
          return buildNumberCell(ref, Math.round(Number(val) || 0), styleId)
        }
        if (type === 'status') {
          const rawKey = String(row._rawStatus ?? val ?? '').toUpperCase().trim()
          const styleId = STATUS_STYLE_MAP[rawKey] || (isOdd ? 13 : 12)
          const display = String(val ?? '-').replace(/_/g, ' ')
          return buildInlineStringCell(ref, display || '—', styleId)
        }
        if (type === 'bold') {
          return buildInlineStringCell(ref, val ?? '-', isHighlight ? 28 : isOdd ? 7 : 6)
        }
        if (type === 'center') {
          return buildInlineStringCell(ref, val ?? '—', isHighlight ? 28 : isOdd ? 13 : 12)
        }
        const styleId = isHighlight
          ? col.align === 'right'
            ? 31
            : 28
          : isOdd
            ? 9
            : 8
        return buildInlineStringCell(ref, val ?? '—', styleId)
      })
      .join('')

    rowXmls.push(`<row r="${rowNum}" ht="${isHighlight ? 22 : 21}" customHeight="1">${cells}</row>`)
  })

  // Dynamic Totals Row using SUBTOTAL(109, ...)
  const mergeRefs = [`A1:${lastCol}1`, `A2:${lastCol}2`]
  if (shouldRenderTotals) {
    const firstSumIdx = columns.findIndex((c) => c.sumTotal)
    const labelText = totalLabel || `Total (${rows.length} ${rows.length === 1 ? 'Record' : 'Records'})`

    const totalCells = columns
      .map((col, ci) => {
        const ref = `${colLetter(ci)}${totalRowNum}`
        if (ci === 0 && firstSumIdx > 0) {
          return buildInlineStringCell(ref, labelText, 18)
        }
        if (ci < firstSumIdx) {
          return `<c r="${ref}" s="18"/>`
        }
        if (col.sumTotal) {
          const totalVal = colTotals[ci]
          const range = `${colLetter(ci)}${firstDataRowNum}:${colLetter(ci)}${lastDataRowNum}`
          if (col.type === 'integer') {
            return buildFormulaCell(ref, `SUBTOTAL(109,${range})`, totalVal, 23)
          }
          let styleId = 19
          if (col.totalTone === 'emerald') styleId = 20
          else if (col.totalTone === 'amber') styleId = 21
          else if (col.totalTone === 'rose') styleId = 32
          else if (col.totalTone === 'auto') styleId = totalVal > 0 ? 21 : 20
          return buildFormulaCell(ref, `SUBTOTAL(109,${range})`, totalVal, styleId)
        }
        return `<c r="${ref}" s="22"/>`
      })
      .join('')

    if (firstSumIdx > 1) {
      mergeRefs.push(`A${totalRowNum}:${colLetter(firstSumIdx - 1)}${totalRowNum}`)
    }

    rowXmls.push(`<row r="${totalRowNum}" ht="25" customHeight="1">${totalCells}</row>`)
  }

  const sheetViewsXml = freezeHeader
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${headerRowNum}" topLeftCell="A${firstDataRowNum}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>'

  const autoFilterXml = autoFilter
    ? `<autoFilter ref="A${headerRowNum}:${lastCol}${Math.max(headerRowNum, lastDataRowNum)}"/>`
    : ''

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  ${sheetViewsXml}
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowXmls.join('')}</sheetData>
  ${autoFilterXml}
  <mergeCells count="${mergeRefs.length}">${mergeRefs.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>
  <pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>
  <pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>
</worksheet>`
}

/**
 * Generates and downloads a multi-sheet styled OOXML (.xlsx) workbook.
 */
export function downloadStyledWorkbook({ filename = 'ManageMyPG_Report.xlsx', sheets = [] }) {
  if (!Array.isArray(sheets) || sheets.length === 0) return

  const usedNames = new Set()
  const safeSheets = sheets.map((s) => ({
    ...s,
    safeName: sanitizeSheetName(s.sheetName, usedNames),
  }))

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  ${safeSheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('\n  ')}
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${safeSheets
      .map((s, i) => `<sheet name="${escapeXml(s.safeName)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('\n    ')}
  </sheets>
</workbook>`

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${safeSheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join('\n  ')}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`

  const files = [
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: ROOT_RELS_XML },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: STYLES_XML },
    ...safeSheets.map((s, i) => ({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      content: buildWorksheetXml(s),
    })),
  ]

  const blob = createZipBlob(files)
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generates and downloads a single-sheet styled OOXML (.xlsx) workbook.
 */
export function downloadStyledExcel({ filename = 'ManageMyPG_Report.xlsx', ...sheet }) {
  downloadStyledWorkbook({ filename, sheets: [sheet] })
}

/**
 * Rent Management Hub styled Excel export wrapper.
 */
export function downloadRentReportExcel({
  filename = 'ManageMyPG_Rent_Report.xlsx',
  sheetName = 'Rent Report',
  title = 'ManageMyPG — Rent Management Report',
  subtitle = '',
  rows = [],
}) {
  downloadStyledExcel({
    filename,
    sheetName,
    title,
    subtitle,
    totalLabel: `Total (${rows.length} ${rows.length === 1 ? 'Tenant' : 'Tenants'})`,
    columns: [
      { key: 'tenantName', label: 'Tenant Name', type: 'bold', minWidth: 20, maxWidth: 42 },
      { key: 'bedDetails', label: 'Bed Details', type: 'text', minWidth: 16, maxWidth: 30 },
      { key: 'rentAmount', label: 'Rent Amount', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 16, maxWidth: 22 },
      { key: 'paidAmount', label: 'Paid Amount', type: 'currency', sumTotal: true, totalTone: 'emerald', minWidth: 16, maxWidth: 22 },
      { key: 'pendingAmount', label: 'Pending Amount', type: 'currency', sumTotal: true, totalTone: 'auto', minWidth: 18, maxWidth: 24 },
      { key: 'statusLabel', label: 'Status', type: 'status', minWidth: 17, maxWidth: 22 },
      { key: 'paymentDate', label: 'Payment Date', type: 'center', minWidth: 16, maxWidth: 22 },
      { key: 'paymentMode', label: 'Payment Mode', type: 'center', minWidth: 17, maxWidth: 24 },
    ],
    rows: rows.map((r) => ({ ...r, _rawStatus: r.statusRaw || r.statusLabel })),
  })
}

/**
 * Minimal RFC-4180 CSV parser (handles quoted fields, escaped quotes, CRLF/LF).
 * Strips backend formula-neutralizing leading apostrophes before non-text conversion.
 */
export function parseCsvText(csvText) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  const text = String(csvText || '').replace(/^\uFEFF/, '')

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((c) => c.length > 0)) rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.some((c) => c.length > 0)) rows.push(row)
  }
  return rows.map((r) =>
    r.map((cell) => (/^'[=+\-@\t\r]/.test(cell) ? cell.slice(1) : cell))
  )
}
