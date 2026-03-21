#!/usr/bin/env python3
"""
IDM (Inland Diaspora Mission) Pitch Deck Generator
Story-First approach for supporter pitch deck
"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import os

# ── Design Constants ──
BG_COLOR = RGBColor(0x33, 0x33, 0x33)       # Dark background
WHITE = RGBColor(0xFF, 0xFF, 0xFF)           # Main text
ORANGE = RGBColor(0xF5, 0x92, 0x1B)          # Accent
LIGHT_GRAY = RGBColor(0xBB, 0xBB, 0xBB)     # Subtitle/secondary
DARK_GRAY = RGBColor(0x55, 0x55, 0x55)       # Subtle elements
FONT_MAIN = "맑은 고딕"
FONT_EN = "Georgia"

SLIDE_WIDTH = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)


def set_slide_bg(slide, color=BG_COLOR):
    """Set slide background color."""
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_textbox(slide, left, top, width, height, text, font_size=18,
                color=WHITE, bold=False, alignment=PP_ALIGN.LEFT,
                font_name=FONT_MAIN, line_spacing=1.5):
    """Add a text box with styling."""
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = font_name
    p.alignment = alignment
    p.space_after = Pt(0)
    p.line_spacing = Pt(font_size * line_spacing)
    return txBox, tf


def add_multiline_textbox(slide, left, top, width, height, lines,
                          default_size=18, default_color=WHITE,
                          alignment=PP_ALIGN.LEFT, line_spacing=1.5):
    """Add textbox with multiple styled lines.
    lines: list of dicts with keys: text, size, color, bold, font_name
    """
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True

    for i, line_info in enumerate(lines):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()

        text = line_info.get("text", "")
        size = line_info.get("size", default_size)
        color = line_info.get("color", default_color)
        bold = line_info.get("bold", False)
        font_name = line_info.get("font_name", FONT_MAIN)
        spacing_after = line_info.get("spacing_after", 6)

        p.text = text
        p.font.size = Pt(size)
        p.font.color.rgb = color
        p.font.bold = bold
        p.font.name = font_name
        p.alignment = alignment
        p.space_after = Pt(spacing_after)
        p.line_spacing = Pt(size * line_spacing)

    return txBox, tf


def add_rectangle(slide, left, top, width, height, fill_color=ORANGE):
    """Add a colored rectangle shape."""
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.fill.background()
    return shape


def add_rounded_rect(slide, left, top, width, height, fill_color=ORANGE):
    """Add a rounded rectangle shape."""
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.fill.background()
    return shape


def add_line(slide, start_x, start_y, end_x, end_y, color=ORANGE, width=Pt(2)):
    """Add a line connector."""
    connector = slide.shapes.add_connector(
        1, start_x, start_y, end_x, end_y  # MSO_CONNECTOR.STRAIGHT = 1
    )
    connector.line.color.rgb = color
    connector.line.width = width
    return connector


# ── Slide Builders ──

def slide_01_cover(prs):
    """Cover slide."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])  # Blank
    set_slide_bg(slide)

    # Border rectangle (logo placeholder)
    border_w, border_h = Inches(5), Inches(2.8)
    border_left = (SLIDE_WIDTH - border_w) // 2
    border_top = Inches(1.8)
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, border_left, border_top, border_w, border_h)
    shape.fill.background()
    shape.line.color.rgb = WHITE
    shape.line.width = Pt(1.5)

    # Title text inside border
    lines = [
        {"text": "Inland", "size": 52, "color": WHITE, "bold": False, "font_name": FONT_EN, "spacing_after": 0},
        {"text": "Diaspora", "size": 52, "color": WHITE, "bold": False, "font_name": FONT_EN, "spacing_after": 0},
        {"text": "Mission", "size": 52, "color": WHITE, "bold": False, "font_name": FONT_EN, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, border_left + Inches(0.5), border_top + Inches(0.2),
                          border_w - Inches(1), border_h - Inches(0.4), lines,
                          alignment=PP_ALIGN.RIGHT, line_spacing=1.2)

    # Subtitle
    add_textbox(slide, Inches(0), Inches(5.2), SLIDE_WIDTH, Inches(0.6),
                "The Mission from Within", font_size=20, color=LIGHT_GRAY,
                alignment=PP_ALIGN.CENTER, font_name=FONT_EN)

    # Date
    add_textbox(slide, Inches(0.8), Inches(0.4), Inches(3), Inches(0.5),
                "2026", font_size=14, color=LIGHT_GRAY)


def slide_02_hook(prs):
    """Hook - 한 청년의 이야기."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    lines = [
        {"text": "스무 살. 서울.", "size": 36, "color": WHITE, "bold": True, "spacing_after": 20},
        {"text": "", "size": 12, "spacing_after": 8},
        {"text": "아침에 눈을 뜨면 볼 사람이 없다.", "size": 26, "color": LIGHT_GRAY, "spacing_after": 12},
        {"text": "갈 곳도 없다.", "size": 26, "color": LIGHT_GRAY, "spacing_after": 12},
        {"text": "스마트폰을 켜고,", "size": 26, "color": LIGHT_GRAY, "spacing_after": 12},
        {"text": "또 하루가 시작된다.", "size": 26, "color": WHITE, "bold": True, "spacing_after": 20},
    ]
    add_multiline_textbox(slide, Inches(1.5), Inches(1.5), Inches(10), Inches(5),
                          lines, line_spacing=1.4)

    # Subtle label
    add_textbox(slide, Inches(1.5), Inches(6.2), Inches(5), Inches(0.4),
                "이것은 누군가의 오늘입니다.", font_size=14, color=ORANGE)


def slide_03_not_one_story(prs):
    """이것은 한 사람의 이야기가 아닙니다."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title with highlight background
    add_rectangle(slide, Inches(0.8), Inches(0.6), Inches(8.5), Inches(0.7), fill_color=RGBColor(0x00, 0x00, 0x00))
    add_textbox(slide, Inches(1), Inches(0.6), Inches(8), Inches(0.7),
                "이것은 한 사람의 이야기가 아닙니다", font_size=30, color=WHITE, bold=True)

    # 4 problems
    problems = [
        ("1/", "가정의 붕괴", "와 역할 모델의 부재"),
        ("2/", "극심한 경쟁", "과 고립, 관계의 단절"),
        ("3/", "증가하는 우울, 자살,", " 분노와 혐오의 문화"),
        ("4/", "결국 다시 가정을 이루게 되었을 때", " 대물림 되는 상처"),
    ]

    y_start = Inches(2.0)
    for i, (num, highlight, rest) in enumerate(problems):
        y = y_start + Inches(i * 0.9)

        # Number
        add_textbox(slide, Inches(1.2), y, Inches(0.6), Inches(0.5),
                    num, font_size=20, color=ORANGE, bold=True)

        # Problem text (highlight + rest combined)
        txBox = slide.shapes.add_textbox(Inches(1.8), y, Inches(9), Inches(0.5))
        tf = txBox.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]

        run1 = p.add_run()
        run1.text = highlight
        run1.font.size = Pt(20)
        run1.font.color.rgb = ORANGE
        run1.font.bold = True
        run1.font.name = FONT_MAIN

        run2 = p.add_run()
        run2.text = rest
        run2.font.size = Pt(20)
        run2.font.color.rgb = WHITE
        run2.font.name = FONT_MAIN

    # Bottom quote
    add_textbox(slide, Inches(1.2), Inches(5.8), Inches(10), Inches(0.8),
                "이 단절은 개인의 문제가 아니라 구조의 문제입니다.",
                font_size=18, color=LIGHT_GRAY)


def slide_04_inland_diaspora(prs):
    """인랜드 디아스포라 개념."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Big title
    add_rectangle(slide, Inches(0.8), Inches(0.8), Inches(4.5), Inches(1.6), fill_color=RGBColor(0x00, 0x00, 0x00))
    lines_title = [
        {"text": "인랜드", "size": 44, "color": WHITE, "bold": True, "spacing_after": 4},
        {"text": "디아스포라", "size": 44, "color": WHITE, "bold": True, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.0), Inches(0.8), Inches(4), Inches(1.6),
                          lines_title, line_spacing=1.15)

    # Description
    lines_desc = [
        {"text": "대한민국의 차세대는", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "과거 어느 세대와도 다른 환경 속에서 성장했습니다.", "size": 18, "color": WHITE, "spacing_after": 16},
        {"text": "그들은 같은 땅에 살고 있지만,", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "기성 세대와는 전혀 다른 문화, 언어, 가치관 속에서 자라났습니다.", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "가정과 사회, 공동체의 연결이 약해진 자리에서", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "삶의 기준과 방향을 스스로 만들어야 했던 세대입니다.", "size": 18, "color": ORANGE, "bold": True, "spacing_after": 24},
        {"text": "문제는 그들이 '방향을 잃어서'가 아닙니다.", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "방향을 제시해 줄 목자와 공동체를 만나지 못했기 때문입니다.", "size": 18, "color": ORANGE, "bold": True, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(6), Inches(1.0), Inches(6.5), Inches(5.5),
                          lines_desc, line_spacing=1.3)


def slide_05_why_existing_fails(prs):
    """왜 기존 방식은 닿지 못하는가."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.6), Inches(9), Inches(1.3), fill_color=RGBColor(0x00, 0x00, 0x00))
    lines_title = [
        {"text": "방황하는 청년. 무너진 가정.", "size": 34, "color": WHITE, "bold": True, "spacing_after": 4},
        {"text": "끊어지지 않는 악순환", "size": 34, "color": WHITE, "bold": True, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.0), Inches(0.6), Inches(8.5), Inches(1.3),
                          lines_title, line_spacing=1.15)

    # Content
    lines_content = [
        {"text": "국가의 제도와 교육, 정책은 이 문제를 해결하기엔 한계가 있습니다.", "size": 18, "color": WHITE, "spacing_after": 8},
        {"text": "교회와 지역 공동체 역시, 물리적·문화적 거리로 인해", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "이들에게 닿지 못하는 경우가 많습니다.", "size": 18, "color": WHITE, "spacing_after": 24},
        {"text": "이 악순환을 끊기 위해 필요한 것은", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "또 하나의 복지 제도가 메시지가 아니라,", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "성경적 가치관과 함께하는 사람 곁으로 들어가는 선교입니다.", "size": 20, "color": ORANGE, "bold": True, "spacing_after": 24},
        {"text": "상처를 이해하고, 삶의 기준을 다시 세워주며,", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "성경적 세계관 안에서 삶을 해석할 수 있도록", "size": 18, "color": ORANGE, "bold": True, "spacing_after": 4},
        {"text": "함께 걸어주는 공동체가 필요합니다.", "size": 18, "color": ORANGE, "bold": True, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.2), Inches(2.5), Inches(10), Inches(4.5),
                          lines_content, line_spacing=1.3)


def slide_06_calling(prs):
    """IDM의 부르심 - The Mission from Within."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.6), Inches(6), Inches(1.5), fill_color=RGBColor(0x00, 0x00, 0x00))
    lines_title = [
        {"text": '"IDM의 부르심"', "size": 34, "color": WHITE, "bold": True, "spacing_after": 4},
        {"text": "The Mission from Within.", "size": 30, "color": WHITE, "font_name": FONT_EN, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.0), Inches(0.6), Inches(5.5), Inches(1.5),
                          lines_title, line_spacing=1.2)

    # Bible verse
    lines_verse = [
        {"text": "I have other sheep that are not of this sheep pen.", "size": 16, "color": LIGHT_GRAY, "font_name": FONT_EN, "spacing_after": 2},
        {"text": "I must bring them also. They too will listen to my voice,", "size": 16, "color": LIGHT_GRAY, "font_name": FONT_EN, "spacing_after": 2},
        {"text": "and there shall be one flock and one shepherd.", "size": 16, "color": LIGHT_GRAY, "font_name": FONT_EN, "spacing_after": 16},
        {"text": "또 이 우리에 들지 아니한 다른 양들이 내게 있어", "size": 16, "color": ORANGE, "spacing_after": 2},
        {"text": "내가 인도하여야 할 터이니 그들도 내 음성을 듣고", "size": 16, "color": ORANGE, "spacing_after": 2},
        {"text": "한 무리, 한 목자가 되리라.", "size": 16, "color": ORANGE, "spacing_after": 8},
        {"text": "요한복음 10:16", "size": 14, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.2), Inches(2.5), Inches(10), Inches(2.8),
                          lines_verse, line_spacing=1.3)

    # Mission statement
    lines_mission = [
        {"text": "IDM은, 청년들의 언어로 성경적 세계관을 번역하고,", "size": 17, "color": WHITE, "spacing_after": 4},
        {"text": "그들의 마음속에 복음의 불씨를 살립니다.", "size": 17, "color": WHITE, "spacing_after": 8},
        {"text": "하나님께서 만드신 아름다운 세상을 경험하게 하고,", "size": 17, "color": WHITE, "spacing_after": 4},
        {"text": "사랑을 삶으로 실천하는 공동체를 세웁니다.", "size": 17, "color": WHITE, "spacing_after": 12},
        {"text": "그렇게 모인 공동체는 대한민국 차세대를 살리고", "size": 17, "color": ORANGE, "bold": True, "spacing_after": 4},
        {"text": "더 나아가 열방에 복음을 전하는 선교를 실천합니다.", "size": 17, "color": ORANGE, "bold": True, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(2.5), Inches(5.0), Inches(9), Inches(2.2),
                          lines_mission, alignment=PP_ALIGN.CENTER, line_spacing=1.3)


def slide_07_social_media(prs):
    """소셜미디어로 다가가다 - 핵심 차별화."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.6), Inches(8), Inches(0.7), fill_color=RGBColor(0x00, 0x00, 0x00))
    add_textbox(slide, Inches(1.0), Inches(0.6), Inches(7.5), Inches(0.7),
                "소셜미디어로 다가가다", font_size=32, color=WHITE, bold=True)

    # Core message
    lines = [
        {"text": "다음세대가 이미 있는 곳에서,", "size": 22, "color": WHITE, "spacing_after": 4},
        {"text": "그들의 언어로 복음을 전합니다.", "size": 22, "color": ORANGE, "bold": True, "spacing_after": 24},
        {"text": "인생에 돈, 명예, 물질 말고도", "size": 18, "color": WHITE, "spacing_after": 4},
        {"text": "중요한 것이 많다는 것을 알려주는 사역.", "size": 18, "color": WHITE, "spacing_after": 24},
        {"text": '"판단이 아닌 이해, 강요가 아닌 초대의 언어"', "size": 18, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.2), Inches(1.8), Inches(6), Inches(3.5),
                          lines, line_spacing=1.4)

    # Two columns: Online / Offline
    # Online box
    add_rounded_rect(slide, Inches(7.5), Inches(1.8), Inches(5), Inches(2.2),
                     fill_color=RGBColor(0x44, 0x44, 0x44))
    lines_online = [
        {"text": "온라인", "size": 18, "color": ORANGE, "bold": True, "spacing_after": 8},
        {"text": "소셜미디어 기반 메시지 확산", "size": 15, "color": WHITE, "spacing_after": 4},
        {"text": "디지털 콘텐츠 제작 및 배포", "size": 15, "color": LIGHT_GRAY, "spacing_after": 4},
        {"text": "온라인 커뮤니티 운영", "size": 15, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(7.8), Inches(2.0), Inches(4.5), Inches(2),
                          lines_online, line_spacing=1.3)

    # Offline box
    add_rounded_rect(slide, Inches(7.5), Inches(4.3), Inches(5), Inches(2.2),
                     fill_color=RGBColor(0x44, 0x44, 0x44))
    lines_offline = [
        {"text": "오프라인", "size": 18, "color": ORANGE, "bold": True, "spacing_after": 8},
        {"text": "학교, 교회, 소년원·교도소 등", "size": 15, "color": WHITE, "spacing_after": 4},
        {"text": "접근이 가장 어려운 현장으로", "size": 15, "color": LIGHT_GRAY, "spacing_after": 4},
        {"text": "직접 찾아감", "size": 15, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(7.8), Inches(4.5), Inches(4.5), Inches(2),
                          lines_offline, line_spacing=1.3)


def slide_08_approach(prs):
    """메세지 - 채널 - 공동체."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.5), Inches(5.5), Inches(0.7), fill_color=RGBColor(0x00, 0x00, 0x00))
    add_textbox(slide, Inches(1.0), Inches(0.5), Inches(5), Inches(0.7),
                "IDM의 접근 방법", font_size=30, color=WHITE, bold=True)

    # 3 columns
    col_width = Inches(3.5)
    col_gap = Inches(0.4)
    start_x = Inches(0.9)
    header_y = Inches(2.0)
    content_y = Inches(2.8)

    columns = [
        {
            "title": "메세지",
            "items": [
                "차세대 디아스포라에 맞는",
                "성경적 메시지와 콘텐츠 개발",
                "",
                "판단이 아닌 이해,",
                "강요가 아닌 초대의 언어",
            ]
        },
        {
            "title": "채널",
            "items": [
                "온라인: 소셜미디어 기반",
                "메시지 확산",
                "",
                "오프라인: 학교, 교회,",
                "소년원·교도소 등 접근이",
                "가장 어려운 현장으로 직접 찾아감",
            ]
        },
        {
            "title": "공동체",
            "items": [
                "온라인 커뮤니티 +",
                "오프라인 모임",
                "",
                "30% 예배",
                "30% 교육",
                "40% 교제",
            ]
        },
    ]

    for i, col in enumerate(columns):
        x = start_x + (col_width + col_gap) * i

        # Orange header bar
        add_rectangle(slide, x, header_y, col_width, Inches(0.5), fill_color=ORANGE)
        add_textbox(slide, x, header_y, col_width, Inches(0.5),
                    col["title"], font_size=18, color=WHITE, bold=True,
                    alignment=PP_ALIGN.CENTER)

        # Content items
        content_lines = []
        for item in col["items"]:
            if item == "":
                content_lines.append({"text": "", "size": 10, "spacing_after": 8})
            else:
                content_lines.append({"text": "  " + item, "size": 14, "color": LIGHT_GRAY, "spacing_after": 2})

        add_multiline_textbox(slide, x + Inches(0.2), content_y, col_width - Inches(0.4), Inches(3.5),
                              content_lines, line_spacing=1.3)


def slide_09_three_ministries(prs):
    """IDM의 3대 사역."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.5), Inches(4), Inches(0.7), fill_color=RGBColor(0x00, 0x00, 0x00))
    add_textbox(slide, Inches(1.0), Inches(0.5), Inches(3.5), Inches(0.7),
                "IDM의 사역", font_size=30, color=WHITE, bold=True)

    col_width = Inches(3.5)
    col_gap = Inches(0.4)
    start_x = Inches(0.9)
    header_y = Inches(1.8)
    content_y = Inches(2.6)

    ministries = [
        {
            "title": "1/ 정체성 회복 사역",
            "items": [
                "성경이 말하는 남성, 여성,",
                "인간의 존엄에 대한 재정의",
                "",
                "삶의 목적, 삶의 방식에 대한",
                "세계관 회복",
            ]
        },
        {
            "title": "2/ 가정 회복 사역",
            "items": [
                "가정이 무너지는 원인을",
                "함께 이해",
                "",
                "부부, 부모, 자녀의",
                "성경적 역할 회복",
                "",
                "건강한 관계의 모델 제시",
            ]
        },
        {
            "title": "3/ 파송 사역",
            "items": [
                "IDM의 세계관으로 무장된",
                "사람들을 국내·외 선교 현장과",
                "가장 필요한 곳으로 파송",
            ]
        },
    ]

    for i, ministry in enumerate(ministries):
        x = start_x + (col_width + col_gap) * i

        # Orange header
        add_rectangle(slide, x, header_y, col_width, Inches(0.5), fill_color=ORANGE)
        add_textbox(slide, x, header_y, col_width, Inches(0.5),
                    ministry["title"], font_size=16, color=WHITE, bold=True,
                    alignment=PP_ALIGN.CENTER)

        # Content
        content_lines = []
        for item in ministry["items"]:
            if item == "":
                content_lines.append({"text": "", "size": 10, "spacing_after": 8})
            else:
                content_lines.append({"text": "  •  " + item, "size": 14, "color": LIGHT_GRAY, "spacing_after": 2})

        add_multiline_textbox(slide, x + Inches(0.2), content_y, col_width - Inches(0.4), Inches(4),
                              content_lines, line_spacing=1.3)


def slide_10_transformation(prs):
    """다시, 그 청년의 이야기."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    lines = [
        {"text": "스무 살. 서울.", "size": 36, "color": WHITE, "bold": True, "spacing_after": 20},
        {"text": "", "size": 12, "spacing_after": 8},
        {"text": "아침에 눈을 뜨면,", "size": 26, "color": LIGHT_GRAY, "spacing_after": 12},
        {"text": "오늘 만날 형제가 있다.", "size": 26, "color": ORANGE, "spacing_after": 12},
        {"text": "함께 나눌 말씀이 있다.", "size": 26, "color": ORANGE, "spacing_after": 12},
        {"text": "전할 사랑이 있다.", "size": 26, "color": ORANGE, "bold": True, "spacing_after": 30},
        {"text": "이것이 우리가 꿈꾸는 변화입니다.", "size": 22, "color": WHITE, "bold": True, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(1.5), Inches(1.5), Inches(10), Inches(5),
                          lines, line_spacing=1.4)


def slide_11_business_plan(prs):
    """사업 계획 개요."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.5), Inches(4.5), Inches(0.7), fill_color=RGBColor(0x00, 0x00, 0x00))
    add_textbox(slide, Inches(1.0), Inches(0.5), Inches(4), Inches(0.7),
                "사업 계획 개요", font_size=30, color=WHITE, bold=True)

    areas = [
        ("1", "복음 전파 및 선교 사업", "국내외 선교 활동, 선교사 파송, 선교 네트워크 구축", True),
        ("2", "성경 교육 및 세계관 교육 사업", "성경 교육 프로그램, 기독교 세계관 교육, 지도자 양성", False),
        ("3", "신앙 공동체 형성 사업", "공동체 모임, 제자훈련, 교회 및 선교 공동체 협력", True),
        ("4", "미디어 및 콘텐츠 선교 사업", "영상·출판·온라인 콘텐츠, 디지털 플랫폼, 복음 콘텐츠 개발", True),
        ("5", "선교 연구 및 전략 개발 사업", "선교 연구, 전략 개발, 세미나 및 연구 활동", True),
        ("6", "선교 협력 및 네트워크 사업", "교회·선교 단체 협력, 선교 지원, 후원 네트워크 구축", True),
        ("7", "기타 목적 달성 사업", "본 법인의 목적 달성에 필요한 사업", False),
    ]

    y_start = Inches(1.8)
    for i, (num, title, desc, is_priority) in enumerate(areas):
        y = y_start + Inches(i * 0.75)

        # Number circle
        num_color = ORANGE if is_priority else LIGHT_GRAY
        add_textbox(slide, Inches(1.2), y, Inches(0.5), Inches(0.4),
                    num, font_size=18, color=num_color, bold=True)

        # Title
        title_color = WHITE if is_priority else LIGHT_GRAY
        add_textbox(slide, Inches(1.7), y, Inches(5), Inches(0.4),
                    title, font_size=17, color=title_color, bold=is_priority)

        # Description
        add_textbox(slide, Inches(7), y, Inches(5.5), Inches(0.4),
                    desc, font_size=13, color=LIGHT_GRAY)

        # Priority star
        if is_priority:
            add_textbox(slide, Inches(12.5), y, Inches(0.4), Inches(0.4),
                        "★", font_size=14, color=ORANGE)


def slide_12_roadmap(prs):
    """로드맵."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_rectangle(slide, Inches(0.8), Inches(0.5), Inches(3), Inches(0.7), fill_color=RGBColor(0x00, 0x00, 0x00))
    add_textbox(slide, Inches(1.0), Inches(0.5), Inches(2.5), Inches(0.7),
                "로드맵", font_size=30, color=WHITE, bold=True)

    # Timeline horizontal line
    line_y = Inches(3.5)
    add_line(slide, Inches(1), line_y, Inches(12.3), line_y, color=ORANGE, width=Pt(3))

    # Timeline items
    milestones = [
        {
            "year": "2026 상반기",
            "title": "사단법인 설립",
            "desc": "총회 개최\n법인 등기 완료\n기본재산 확보",
        },
        {
            "year": "2026 하반기",
            "title": "사역 런칭",
            "desc": "소셜미디어 사역 시작\n콘텐츠 제작 개시\n온라인 플랫폼 구축",
        },
        {
            "year": "2027",
            "title": "공동체 확장",
            "desc": "첫 오프라인 공동체 모임\n온라인 커뮤니티 확대\n교육 프로그램 개설",
        },
        {
            "year": "2028+",
            "title": "파송 사역",
            "desc": "국내·외 선교 현장 진출\n선교 네트워크 구축\n지속적 확장",
        },
    ]

    for i, ms in enumerate(milestones):
        x = Inches(1.5) + Inches(2.8) * i

        # Dot on timeline
        dot = slide.shapes.add_shape(MSO_SHAPE.OVAL, x + Inches(0.9), line_y - Inches(0.1), Inches(0.2), Inches(0.2))
        dot.fill.solid()
        dot.fill.fore_color.rgb = ORANGE
        dot.line.fill.background()

        # Year (above line)
        add_textbox(slide, x, line_y - Inches(1.2), Inches(2.2), Inches(0.4),
                    ms["year"], font_size=16, color=ORANGE, bold=True,
                    alignment=PP_ALIGN.CENTER)

        # Title (above line)
        add_textbox(slide, x, line_y - Inches(0.7), Inches(2.2), Inches(0.4),
                    ms["title"], font_size=15, color=WHITE, bold=True,
                    alignment=PP_ALIGN.CENTER)

        # Description (below line)
        desc_lines = []
        for line in ms["desc"].split("\n"):
            desc_lines.append({"text": line, "size": 12, "color": LIGHT_GRAY, "spacing_after": 3})
        add_multiline_textbox(slide, x, line_y + Inches(0.4), Inches(2.2), Inches(2),
                              desc_lines, alignment=PP_ALIGN.CENTER, line_spacing=1.3)


def slide_13_first_step(prs):
    """함께 세우는 첫 걸음."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_textbox(slide, Inches(0), Inches(1.0), SLIDE_WIDTH, Inches(0.8),
                "함께 세우는 첫 걸음", font_size=36, color=WHITE, bold=True,
                alignment=PP_ALIGN.CENTER)

    add_textbox(slide, Inches(0), Inches(1.8), SLIDE_WIDTH, Inches(0.5),
                "사단법인 인랜드디아스포라미션 (IDM) 설립", font_size=20, color=LIGHT_GRAY,
                alignment=PP_ALIGN.CENTER)

    # Two boxes: 기본재산 / 운영재산
    box_y = Inches(3.2)
    box_h = Inches(2.5)

    # 기본재산 box
    add_rounded_rect(slide, Inches(3), box_y, Inches(3.2), box_h,
                     fill_color=RGBColor(0x44, 0x44, 0x44))
    lines_basic = [
        {"text": "기본재산", "size": 16, "color": ORANGE, "bold": True, "spacing_after": 12},
        {"text": "3억원", "size": 42, "color": WHITE, "bold": True, "spacing_after": 12},
        {"text": "법인 설립의 기초가 되는", "size": 13, "color": LIGHT_GRAY, "spacing_after": 2},
        {"text": "필수 자산", "size": 13, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(3.3), box_y + Inches(0.3), Inches(2.6), box_h - Inches(0.5),
                          lines_basic, alignment=PP_ALIGN.CENTER, line_spacing=1.2)

    # 운영재산 box
    add_rounded_rect(slide, Inches(7.1), box_y, Inches(3.2), box_h,
                     fill_color=RGBColor(0x44, 0x44, 0x44))
    lines_ops = [
        {"text": "운영재산", "size": 16, "color": ORANGE, "bold": True, "spacing_after": 12},
        {"text": "0.5억원", "size": 42, "color": WHITE, "bold": True, "spacing_after": 12},
        {"text": "초기 사역 운영을 위한", "size": 13, "color": LIGHT_GRAY, "spacing_after": 2},
        {"text": "운영 자금", "size": 13, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(7.4), box_y + Inches(0.3), Inches(2.6), box_h - Inches(0.5),
                          lines_ops, alignment=PP_ALIGN.CENTER, line_spacing=1.2)

    # Bottom quote
    add_textbox(slide, Inches(0), Inches(6.2), SLIDE_WIDTH, Inches(0.5),
                '"이 사역의 기초를 함께 놓아주세요"', font_size=18, color=ORANGE,
                alignment=PP_ALIGN.CENTER)


def slide_14_cta(prs):
    """참여 방법 (CTA)."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Title
    add_textbox(slide, Inches(0), Inches(1.2), SLIDE_WIDTH, Inches(0.8),
                "인랜드 디아스포라의\n첫 번째 동역자가 되어주세요",
                font_size=32, color=WHITE, bold=True,
                alignment=PP_ALIGN.CENTER)

    # CTA details box
    add_rounded_rect(slide, Inches(3.5), Inches(2.8), Inches(6.3), Inches(3.5),
                     fill_color=RGBColor(0x3D, 0x3D, 0x3D))

    lines_cta = [
        {"text": "출연금 참여 안내", "size": 20, "color": ORANGE, "bold": True, "spacing_after": 20},
        {"text": "참여 방법:  [출연금 참여 절차 안내]", "size": 16, "color": WHITE, "spacing_after": 10},
        {"text": "계좌 정보:  [은행명 / 계좌번호 / 예금주]", "size": 16, "color": WHITE, "spacing_after": 10},
        {"text": "문의:  [담당자명 / 연락처 / 이메일]", "size": 16, "color": WHITE, "spacing_after": 20},
        {"text": "기부금영수증 발급 가능", "size": 14, "color": LIGHT_GRAY, "spacing_after": 4},
        {"text": "(공익목적 사업 출연 -> 당해연도 기부금영수증 처리)", "size": 13, "color": LIGHT_GRAY, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, Inches(4.0), Inches(3.0), Inches(5.3), Inches(3.2),
                          lines_cta, alignment=PP_ALIGN.LEFT, line_spacing=1.3)


def slide_15_closing(prs):
    """Closing slide."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_bg(slide)

    # Border rectangle (logo)
    border_w, border_h = Inches(5.5), Inches(3)
    border_left = (SLIDE_WIDTH - border_w) // 2
    border_top = Inches(1.6)
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, border_left, border_top, border_w, border_h)
    shape.fill.background()
    shape.line.color.rgb = WHITE
    shape.line.width = Pt(1.5)

    lines_logo = [
        {"text": "Inland", "size": 56, "color": WHITE, "bold": False, "font_name": FONT_EN, "spacing_after": 0},
        {"text": "Diaspora", "size": 56, "color": WHITE, "bold": False, "font_name": FONT_EN, "spacing_after": 0},
        {"text": "Mission", "size": 56, "color": WHITE, "bold": False, "font_name": FONT_EN, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, border_left + Inches(0.5), border_top + Inches(0.2),
                          border_w - Inches(1), border_h - Inches(0.4), lines_logo,
                          alignment=PP_ALIGN.RIGHT, line_spacing=1.15)

    # Subtitle
    add_textbox(slide, Inches(0), Inches(5.2), SLIDE_WIDTH, Inches(0.5),
                "The Mission from Within.", font_size=20, color=LIGHT_GRAY,
                alignment=PP_ALIGN.CENTER, font_name=FONT_EN)

    # Thank you
    add_textbox(slide, Inches(0), Inches(6.0), SLIDE_WIDTH, Inches(0.5),
                "감사합니다", font_size=18, color=LIGHT_GRAY,
                alignment=PP_ALIGN.CENTER)


# ── IDM Logo on corner (slides 3-14) ──

def add_corner_logo(slide):
    """Add small IDM logo text in top-right corner."""
    logo_w = Inches(1.2)
    logo_h = Inches(0.9)
    logo_left = SLIDE_WIDTH - logo_w - Inches(0.3)
    logo_top = Inches(0.3)

    # Small border
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, logo_left, logo_top, logo_w, logo_h)
    shape.fill.background()
    shape.line.color.rgb = WHITE
    shape.line.width = Pt(0.75)

    lines = [
        {"text": "Inland", "size": 11, "color": WHITE, "font_name": FONT_EN, "spacing_after": 0},
        {"text": "Diaspora", "size": 11, "color": WHITE, "font_name": FONT_EN, "spacing_after": 0},
        {"text": "Mission", "size": 11, "color": WHITE, "font_name": FONT_EN, "spacing_after": 0},
    ]
    add_multiline_textbox(slide, logo_left + Inches(0.08), logo_top + Inches(0.05),
                          logo_w - Inches(0.15), logo_h - Inches(0.1), lines,
                          alignment=PP_ALIGN.RIGHT, line_spacing=1.1)


# ── Main ──

def main():
    prs = Presentation()
    prs.slide_width = SLIDE_WIDTH
    prs.slide_height = SLIDE_HEIGHT

    # Build all slides
    slide_01_cover(prs)
    slide_02_hook(prs)
    slide_03_not_one_story(prs)
    slide_04_inland_diaspora(prs)
    slide_05_why_existing_fails(prs)
    slide_06_calling(prs)
    slide_07_social_media(prs)
    slide_08_approach(prs)
    slide_09_three_ministries(prs)
    slide_10_transformation(prs)
    slide_11_business_plan(prs)
    slide_12_roadmap(prs)
    slide_13_first_step(prs)
    slide_14_cta(prs)
    slide_15_closing(prs)

    # Add corner logo to slides 3-14 (index 2-13)
    for i in range(2, 14):
        add_corner_logo(prs.slides[i])

    # Save
    output_dir = os.path.dirname(os.path.abspath(__file__))
    output_path = os.path.join(output_dir, "IDM_Pitch_Deck.pptx")
    prs.save(output_path)
    print(f"Pitch deck saved to: {output_path}")
    print(f"Total slides: {len(prs.slides)}")


if __name__ == "__main__":
    main()
