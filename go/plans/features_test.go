package plans

import "testing"

func TestFeatureTextFallsBackToEnglish(t *testing.T) {
	line := Features.Plus[1]
	for lang, want := range map[string]string{
		"de":    line.Label["de"],
		"de-AT": line.Label["de"],
		"nb":    line.Label["no"],
		"xx":    line.Label["en"],
		"":      line.Label["en"],
	} {
		if got := line.Text(lang); got != want || got == "" {
			t.Errorf("Text(%q) = %q, want %q", lang, got, want)
		}
	}
}

func TestEveryFeatureLineHasEveryLocaleAndAListedIcon(t *testing.T) {
	icons := map[string]bool{}
	for _, i := range FeatureIcons {
		icons[i] = true
	}
	for _, line := range append(append([]FeatureLine{}, Features.Free...), Features.Plus...) {
		if !icons[line.Icon] {
			t.Errorf("%s: icon %s not in FeatureIcons", line.ID, line.Icon)
		}
		for _, l := range FeatureLocales {
			if line.Label[l] == "" {
				t.Errorf("%s: missing %s", line.ID, l)
			}
		}
	}
}
