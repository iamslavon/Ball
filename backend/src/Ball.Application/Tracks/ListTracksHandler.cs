namespace Ball.Application.Tracks;

/// <summary>Lists the tracks players can play (published ones), alphabetically by name (case-insensitive).</summary>
public sealed class ListTracksHandler(ITrackRepository tracks)
{
    public async Task<IReadOnlyList<TrackSummary>> HandleAsync(CancellationToken cancellationToken)
    {
        var summaries = await tracks.ListSummariesAsync(cancellationToken);
        return summaries.OrderBy(t => t.Name, StringComparer.OrdinalIgnoreCase).ToList();
    }
}
