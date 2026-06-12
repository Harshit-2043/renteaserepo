import zipfile
import xml.etree.ElementTree as ET
import sys
import os

def extract_docx_text(docx_path):
    namespaces = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    text_parts = []
    
    if not os.path.exists(docx_path):
        return f"Error: File not found {docx_path}"
        
    try:
        with zipfile.ZipFile(docx_path) as docx:
            xml_content = docx.read('word/document.xml')
            root = ET.fromstring(xml_content)
            
            body = root.find('.//w:body', namespaces)
            if body is not None:
                for child in body:
                    tag = child.tag
                    if tag.endswith('}p'):
                        # Paragraph
                        p_text = []
                        # We also check for paragraph formatting to see if it's a heading
                        # e.g., <w:pStyle w:val="Heading1"/>
                        pPr = child.find('w:pPr', namespaces)
                        is_heading = False
                        heading_level = 0
                        if pPr is not None:
                            pStyle = pPr.find('w:pStyle', namespaces)
                            if pStyle is not None:
                                style_val = pStyle.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val')
                                if style_val and style_val.lower().startswith('heading'):
                                    is_heading = True
                                    try:
                                        heading_level = int(style_val[7:])
                                    except ValueError:
                                        heading_level = 1
                        
                        for t in child.findall('.//w:t', namespaces):
                            if t.text:
                                p_text.append(t.text)
                        
                        text = ''.join(p_text)
                        if is_heading:
                            text_parts.append('#' * heading_level + ' ' + text)
                        else:
                            text_parts.append(text)
                            
                    elif tag.endswith('}tbl'):
                        # Table!
                        table_rows = []
                        for r_idx, row in enumerate(child.findall('.//w:tr', namespaces)):
                            cells = []
                            for cell in row.findall('.//w:tc', namespaces):
                                cell_p_texts = []
                                for p in cell.findall('.//w:p', namespaces):
                                    p_text = "".join(t.text for t in p.findall('.//w:t', namespaces) if t.text)
                                    cell_p_texts.append(p_text)
                                cells.append(" ".join(cell_p_texts).strip())
                            
                            row_str = "| " + " | ".join(cells) + " |"
                            table_rows.append(row_str)
                            
                            # Add table header separator line after the first row
                            if r_idx == 0:
                                sep_str = "| " + " | ".join(["---"] * len(cells)) + " |"
                                table_rows.append(sep_str)
                                
                        text_parts.append('\n'.join(table_rows))
                        text_parts.append('')
            else:
                return "Error: Could not find document body in XML."
    except Exception as e:
        return f"Error reading docx: {str(e)}"
        
    return '\n'.join(text_parts)

if __name__ == '__main__':
    if len(sys.argv) > 1:
        path = sys.argv[1]
    else:
        path = 'RentEase_InDepth_PRD_Antigravity.docx'
    
    extracted_text = extract_docx_text(path)
    # Output using utf-8 to avoid console encoding issues
    sys.stdout.buffer.write(extracted_text.encode('utf-8'))
