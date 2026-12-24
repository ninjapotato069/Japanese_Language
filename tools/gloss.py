"""Meanings in the word lists carry dictionary shorthand: one place to turn them into plain words."""
import re


def tidy_gloss(m):
    """the word lists carry dictionary shorthand: drop it, or turn it into plain words"""
    m = re.sub(r'\s*\((?:same as|e\.g\.|esp\.|erg|POR)[^()]*(?:\([^()]*\)[^()]*)*\)?', '', m)
    tail = ' (respectful)' if '(hon' in m else ' (humble)' if '(hum' in m else ''
    m = re.sub(r'\s*\((?:hon\.|humble|polite|abbr\.|col|arch|vulg\.|male|written expression|Lit\.)\)\s*', ' ', m).strip(' ;')
    if m.count('(') > m.count(')'):
        m = m[:m.rindex('(')].strip(' ;')
    return (m or '?') + tail
